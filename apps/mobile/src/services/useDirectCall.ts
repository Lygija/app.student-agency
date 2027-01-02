import {useCallback,useEffect,useMemo,useState} from 'react';
import {Platform} from 'react-native';
import {usePublicAuth} from './PublicAuthProvider';
import {directCallApi,directCallEnabled,validGuestInvite,type DirectRole} from './direct-call-api';
import type {MediaSession} from './consultation-call.mjs';
type Availability={key:string;role:DirectRole|null;incoming:MediaSession|null;error:string};
export function useDirectCall(allow=true,invite:string|null=null){
 const auth=usePublicAuth(),session=auth.state.session,userToken=auth.getAccessToken;
 const guest=!session&&validGuestInvite(invite)?invite:null;
 const getToken=useCallback(()=>guest?null:userToken(),[guest,userToken]);
 const getInvite=useCallback(()=>guest,[guest]);
 const hasAccess=useCallback(()=>Boolean(getToken()||getInvite()),[getToken,getInvite]);
 const key=directCallEnabled&&Platform.OS==='web'&&allow?(guest?'guest':session?.role==='administrator'?session.userId:''):'';
 const api=useMemo(()=>directCallApi(getToken,getInvite),[getToken,getInvite]);
 const [data,setData]=useState<Availability|null>(null);
 useEffect(()=>{
  if(!key)return;
  const controller=new AbortController();let pending=false, role:DirectRole|null=null;
  const poll=async()=>{
   if(pending||controller.signal.aborted||!hasAccess())return;pending=true;
   try{
    if(!role)role=(await api.status(controller.signal)).role;
    const incoming=role==='recipient'?(await api.incoming(controller.signal))[0]??null:null;
    if(!controller.signal.aborted)setData({key,role,incoming,error:''});
   }catch(e){if(!controller.signal.aborted)setData({key,role:null,incoming:null,error:e instanceof Error?e.message:'Сервис звонков недоступен'});}
   finally{pending=false;}
  };
  void poll();
  const timer=setInterval(()=>void poll(),1500);
  const visible=()=>{if(globalThis.document?.visibilityState==='visible')void poll();};
  globalThis.document?.addEventListener('visibilitychange',visible);
  return()=>{clearInterval(timer);controller.abort();globalThis.document?.removeEventListener('visibilitychange',visible);};
 },[key,api,hasAccess]);
 const visible=data?.key===key?data:null;
 return {auth,api,available:!!key,hasAccess,guest:!!guest,role:visible?.role??null,incoming:visible?.incoming??null,error:visible?.error??''};
}

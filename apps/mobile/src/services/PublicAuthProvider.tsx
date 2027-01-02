import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { createSupabaseOtpAuth, type AuthState, type PublicAuth } from './supabase-otp';

type Context = PublicAuth & { state: AuthState };
const PublicAuthContext = createContext<Context|null>(null);

/** Only mounted in the real public shell. Turned off unless explicitly enabled;
 * never instantiates mock business services. */
export function PublicAuthProvider({children}:{children:ReactNode}) {
  const auth=useMemo(()=>createSupabaseOtpAuth({storage:Platform.OS==='web'?(()=>{try{return globalThis.localStorage;}catch{return undefined;}})():undefined,config:{
    enabled:process.env.EXPO_PUBLIC_STUDENT_AUTH_ENABLED==='1',
    passwordPilot:process.env.EXPO_PUBLIC_STUDENT_ADMIN_PASSWORD_PILOT==='1',
    signupEnabled:process.env.EXPO_PUBLIC_STUDENT_SELF_REGISTRATION_ENABLED==='1',
    origin:process.env.EXPO_PUBLIC_STUDENT_SUPABASE_URL,
    publishableKey:process.env.EXPO_PUBLIC_STUDENT_SUPABASE_PUBLISHABLE_KEY,
  }}),[]);
  const state=useSyncExternalStore(auth.subscribe,auth.getSnapshot,auth.getSnapshot);
  useEffect(()=>{
    void auth.restore();
    const subscription=AppState.addEventListener('change',next=>{
      if(next==='active'){if(auth.getSnapshot().session)void auth.revalidate();else void auth.restore();}
    });
    return ()=>{subscription.remove();auth.dispose();};
  },[auth]);
  const value=useMemo<Context>(()=>({...auth,state}),[auth,state]);
  return <PublicAuthContext.Provider value={value}>{children}</PublicAuthContext.Provider>;
}
export function usePublicAuth():Context {
  const value=useContext(PublicAuthContext);
  if(!value) throw new Error('PublicAuthProvider required');
  return value;
}

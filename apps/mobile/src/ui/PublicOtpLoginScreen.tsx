import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { usePublicAuth } from '@/services/PublicAuthProvider';
import { AuthFault, normalizeAuthEmail, safeAuthNext } from '@/services/supabase-otp';
import { useOnline } from '@/state/connectivity';
import { fmt, strings } from '@/strings';
import { BackButton, Button, Field, Screen, Text } from '@/ui';

const S=strings.auth;
const mask=(email:string)=>{const [name='',domain='']=email.split('@'); return name.slice(0,2)+'•••@'+domain;};
function publicError(e:unknown):string {
  if(!(e instanceof AuthFault)) return 'Вход сейчас недоступен. Попробуйте позже.';
  switch(e.code){
    case 'invalid_email':return S.emailError;
    case 'invalid_code':return S.codeError;
    case 'too_soon':return fmt(S.tooSoon,{sec:e.retryInSec??60});
    case 'expired':return S.expired;
    case 'locked':return S.locked;
    case 'wrong_code':return 'Код неверный или уже недействителен.';
    case 'forbidden':return 'Для этого входа нет подтверждённого доступа. Обратитесь к администратору.';
    case 'disabled':return 'Авторизация пока не подключена.';
    default:return 'Не удалось выполнить вход. Проверьте соединение и попробуйте позже.';
  }
}
/** Public login is independent of demo AuthService and mock account linking. */
export function PublicOtpLoginScreen(){
  const auth=usePublicAuth(),router=useRouter(),online=useOnline();
  const {next}=useLocalSearchParams<{next?:string}>();
  const target=safeAuthNext(next);
  const [step,setStep]=useState<'email'|'code'>('email');
  const [mode,setMode]=useState<'login'|'register'>('login');
  const [email,setEmail]=useState(''),[code,setCode]=useState('');
  const [error,setError]=useState<string|null>(null);
  const [deadline,setDeadline]=useState(0),[tick,setTick]=useState(Date.now);
  const active=useRef(true),operation=useRef(false);
  useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
  const wait=Math.max(0,Math.ceil((deadline-tick)/1000));
  useEffect(()=>{
    if(!deadline||deadline<=Date.now())return;
    const id=setInterval(()=>{const n=Date.now();setTick(n);if(n>=deadline)clearInterval(id);},500);
    return()=>clearInterval(id);
  },[deadline]);
  useEffect(()=>{if(auth.state.session)router.replace(target as never);},[auth.state.session,router,target]);
  const arm=(sec:number)=>{const n=Date.now();setTick(n);setDeadline(n+sec*1000);};
  const request=async()=>{
    if(operation.current||auth.state.busy||!online||wait>0)return;
    const parsed=normalizeAuthEmail(email);
    if(!parsed){setError(S.emailError);return;}
    operation.current=true;setError(null);
    try{
      const answer=await (mode==='register'?auth.registerCode(parsed):auth.requestCode(parsed));
      if(!active.current)return;
      setEmail(answer.email);setCode('');arm(answer.resendInSec);setStep('code');
    }catch(e){
      if(!active.current)return;
      if(e instanceof AuthFault&&e.code==='too_soon')arm(e.retryInSec??60);
      else if(e instanceof AuthFault&&e.code==='unavailable')arm(60);
      if(!(e instanceof AuthFault&&e.code==='busy'))setError(publicError(e));
    }finally{operation.current=false;}
  };
  const verify=async()=>{
    if(operation.current||auth.state.busy||!online)return;
    if(!/^\d{6}$/.test(code)){setError(S.codeError);return;}
    operation.current=true;setError(null);
    try{await auth.verifyCode(email,code);if(active.current)setCode('');}
    catch(e){if(active.current){setError(publicError(e));setCode('');}}
    finally{operation.current=false;}
  };
  const back=()=>{if(auth.state.busy)return; if(step==='code'){setCode('');setError(null);setStep('email');}else if(router.canGoBack())router.back();else router.replace('/');};
  const busy=auth.state.busy;
  if(auth.state.session)return <Screen><Text variant="body">Вход подтверждён.</Text></Screen>;
  if(!auth.enabled)return <Screen><Text variant="h1" role="header">Вход</Text><Text>Авторизация пока не подключена.</Text></Screen>;
  const notice=busy?<Text variant="body-s" color="text-secondary">{strings.common.loading}</Text>:
    !online?<Text variant="body-s" color="warning">{strings.offline.action}</Text>:null;
  const waitNotice=wait>0?<Text variant="body-s" color="text-secondary">{fmt(S.resendIn,{sec:wait})}</Text>:null;
  const switchMode=()=>{if(!busy){setMode(m=>m==='login'?'register':'login');setStep('email');setCode('');setError(null);}};
  if(step==='email')return (
    <Screen footer={!busy&&online&&wait===0?<Button label={mode==='register'?'Получить код регистрации':S.getCode} onPress={request} testID={mode==='register'?'public-register-get-code':'public-login-get-code'}/>:undefined}>
      {!busy?<BackButton onPress={back}/>:null}
      <View style={{gap:8}}><Text variant="h1" role="header">{mode==='register'?'Регистрация по e-mail':S.title}</Text><Text color="text-secondary">{S.text}</Text></View>
      <Field label={S.email} value={email} onChangeText={v=>{if(!busy)setEmail(v.slice(0,120));}} keyboardType="email-address" autoComplete="email" error={error} testID="public-login-email"/>
      <Text variant="caption" color="text-secondary">{mode==='register'?'Регистрация создаёт аккаунт клиента. Роль администратора нельзя выбрать здесь.':'E-mail используется для подтверждения личности.'}</Text>
      {auth.signupEnabled&&!busy?<Button kind="ghost" label={mode==='register'?'Уже есть аккаунт? Войти':'Зарегистрироваться'} testID="public-switch-registration" onPress={switchMode}/>:null}
      {waitNotice}{notice}
    </Screen>);
  return (
    <Screen footer={!busy&&online?<Button label={S.signIn} onPress={verify} testID="public-login-verify"/>:undefined}>
      {!busy?<BackButton onPress={back}/>:null}
      <View style={{gap:8}}><Text variant="h1" role="header">{S.codeTitle}</Text>
        <Text color="text-secondary">Если {mode==='register'?'регистрация':'вход'} для этой почты разрешён, письмо с кодом придёт на {mask(email)}.</Text></View>
      <Field label={S.code} value={code} onChangeText={v=>{if(!busy)setCode(v.replace(/\D/g,'').slice(0,6));}} keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} error={error} testID="public-login-code"/>
      {waitNotice??(!busy&&online?<Button kind="ghost" label={S.resend} onPress={request}/>:null)}
      {!busy?<Button kind="ghost" label={S.changeEmail} onPress={back}/>:null}{notice}
    </Screen>);
}

import { useLocalSearchParams,useRouter } from 'expo-router';
import { useEffect,useRef,useState } from 'react';
import { usePublicAuth } from '@/services/PublicAuthProvider';
import { AuthFault,normalizeAuthEmail,safeAuthNext } from '@/services/supabase-otp';
import { View,TextInput } from 'react-native';
import { useTheme,MAX_FONT_SCALE,TOUCH_MIN } from '@/theme';
import { useOnline } from '@/state/connectivity';
import { BackButton,Button,Field,Screen,Text } from '@/ui';
export function PublicAdminPasswordScreen(){
 const auth=usePublicAuth(),router=useRouter(),online=useOnline(),t=useTheme();
 const {next}=useLocalSearchParams<{next?:string}>();const target=safeAuthNext(next);
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState('');
 const busy=auth.state.busy, mounted=useRef(true),operation=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 useEffect(()=>{if(auth.state.session)router.replace(target as never);},[auth.state.session,router,target]);
 const submit=async()=>{
  if(operation.current||busy||!online)return;
  if(!normalizeAuthEmail(email)||!password){setError('Введите почту и пароль.');return;}
  operation.current=true;setError('');
  try{await auth.signInPassword(email,password);}
  catch(e){if(mounted.current)setError(e instanceof AuthFault&&e.code==='too_soon'?'Слишком много попыток. Попробуйте позже.':e instanceof AuthFault&&e.code==='unavailable'?'Вход временно недоступен.':'Неверные данные или доступ не разрешён.');}
  finally{if(mounted.current)setPassword('');operation.current=false;}
 };
 return <Screen footer={!busy&&online?<Button label="Войти" onPress={()=>void submit()} testID="admin-password-signin"/>:undefined}>
  {!busy?<BackButton onPress={()=>router.canGoBack()?router.back():router.replace('/')}/>:null}
  <Text variant="h1" role="header">Вход в кабинет</Text>
  <Text color="text-secondary">Закрытый тестовый вход для администраторов Student Agency.</Text>
  <Field label="E-mail" value={email} onChangeText={v=>{if(!busy)setEmail(v.slice(0,120));}} keyboardType="email-address" autoComplete="email" testID="admin-password-email"/>
  <View style={{gap:6}}><Text variant="label">Пароль</Text><TextInput accessibilityLabel="Пароль" value={password} onChangeText={v=>{if(!busy)setPassword(v.slice(0,256));}} secureTextEntry autoComplete="current-password" autoCapitalize="none" autoCorrect={false} testID="admin-password-input" maxFontSizeMultiplier={MAX_FONT_SCALE} maxLength={256} style={[t.type('body'),{color:t.color.text,backgroundColor:t.color.surface,borderWidth:1.5,borderColor:t.color['border-strong'],borderRadius:t.radius.md,paddingHorizontal:14,paddingVertical:12,minHeight:Math.max(TOUCH_MIN,52)}]}/></View>
  {error?<View accessibilityRole="alert"><Text color="warning" variant="body-s">{error}</Text></View>:null}
  {busy?<Text>Проверяем вход…</Text>:null}{!online?<Text color="warning">Нет подключения к интернету.</Text>:null}
 </Screen>;
}

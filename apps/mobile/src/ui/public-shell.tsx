import { useRouter, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { SIDEBAR_MIN_WIDTH } from '@/navigation/tabs';
import { type Direction } from '@/data/schemas';
import { DirectionTile } from '@/ui/program';
import { isPublicShell } from '@/config/public-shell';
import { createVitaWeb, freshVitaId } from '@/services/vita-web';
import { MORE_SECTIONS } from '@/navigation/more';
import { strings } from '@/strings';
import { TOUCH_MIN, MAX_FONT_SCALE, useTheme } from '@/theme';
import { Badge, Button, Card, Chip, HorizontalRow, Icon, Screen, Text } from '@/ui';
import { InfoScreen } from '@/ui/info';
import { ListGroup, ListRow } from '@/ui/list';

// Navigation categories from the approved design system, not catalog entries.
export const PUBLIC_DIRECTIONS = [
  { id: 'summer', title: 'Летняя работа', accent: 'blue' },
  { id: 'hotel', title: 'Отели и курорты', accent: 'amber' },
  { id: 'camp', title: 'Лагеря', accent: 'lime' },
  { id: 'teach', title: 'Учителя', accent: 'purple' },
  { id: 'intern', title: 'Стажировки', accent: 'red' },
] as const satisfies readonly Direction[];

function PlaceholderCard({ direction }: { direction: Direction }) {
  const t = useTheme();
  const acc = t.accent(direction.accent);
  const router = useRouter();
  return <Card style={{flex:1,padding:t.space[3]}} onPress={() => router.push({pathname:'/programs',params:{direction:direction.id}})} accessibilityLabel={direction.title + '. Программы подключаются'}>
    <View style={{aspectRatio:16/9,backgroundColor:acc.soft,borderRadius:t.radius.md,overflow:'hidden',padding:t.space[2],alignItems:'flex-start'}}>
      <Svg width="100%" height="100%" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" accessible={false} pointerEvents="none">
        <Circle cx={250} cy={40} r={70} fill={acc.solid} opacity={0.22}/>
        <Circle cx={60} cy={170} r={80} fill={acc.solid} opacity={0.16}/>
        <G transform="translate(150 50) scale(3.2)"><Circle cx={16} cy={7} r={5} fill={acc.solid}/><Path d="M6 30c0-9 4-15 10-15s10 6 10 15z" fill={acc.solid}/></G>
      </Svg>
      <View style={{backgroundColor:t.color.surface,borderRadius:t.radius.sm,paddingHorizontal:t.space[2],paddingVertical:t.space[1]}}>
        <Text variant="overline" style={{color:acc.ink}}>{direction.title}</Text>
      </View>
    </View>
    <Text variant="h3">Программы скоро появятся</Text>
    <Text variant="body-s" color="text-secondary">Данные каталога ещё не подключены</Text>
    <Badge tone="neutral" label="Подключается"/>
  </Card>;
}

function PopularPlaceholders() {
  const t=useTheme();
  const wide=useWindowDimensions().width>=SIDEBAR_MIN_WIDTH;
  const items=[PUBLIC_DIRECTIONS[1],PUBLIC_DIRECTIONS[0],PUBLIC_DIRECTIONS[2]];
  const cards=items.map(d=><View key={d.id} style={wide?{flex:1,minWidth:0}:{width:250,flexShrink:0}}><PlaceholderCard direction={d}/></View>);
  return wide?<View testID="home-popular-grid" style={{flexDirection:'row',gap:t.space[3]}}>{cards}</View>:<HorizontalRow testID="home-popular-row">{cards}</HorizontalRow>;
}

function SearchBox({value,onChange,label,testID}:{value:string;onChange:(s:string)=>void;label:string;testID:string}) {
  const t=useTheme();
  return <View style={{flexDirection:'row',alignItems:'center',gap:t.space[2],minHeight:Math.max(TOUCH_MIN,52),paddingHorizontal:t.space[3],borderRadius:t.radius.md,borderWidth:1.5,borderColor:t.color['border-strong'],backgroundColor:t.color.surface}}>
    <Icon name="search" size={20} color={t.color['text-secondary']}/>
    <TextInput testID={testID} value={value} onChangeText={v=>onChange(v.slice(0,80))} placeholder={label} placeholderTextColor={t.color['text-secondary']} accessibilityLabel={label} maxFontSizeMultiplier={MAX_FONT_SCALE} autoCorrect={false} style={[t.type('body'),{flex:1,color:t.color.text,minHeight:TOUCH_MIN}]}/>
  </View>;
}

function StatusCard({ message }: { message: string }) {
  const t = useTheme();
  return <Card style={{ gap: t.space[2], borderLeftWidth: 4, borderLeftColor: t.color.primary }}>
    <Text variant="overline" color="text-secondary">Скоро</Text>
    <Text variant="h3">Раздел подключается</Text>
    <Text variant="body">{message}</Text>
    <Text variant="body-s" color="text-secondary">Пока здесь нельзя отправить личные данные или заявку.</Text>
  </Card>;
}

export function PublicHome() {
  const t=useTheme();
  const router=useRouter();
  return <Screen>
    <View style={{gap:2}}>
      <Text variant="body-s" color="text-secondary">Student Agency</Text>
      <Text variant="h1" role="header">{strings.home.title}</Text>
    </View>
    <Card style={{borderLeftWidth:4,borderLeftColor:t.color.primary,gap:t.space[3]}}>
      <Text variant="overline" color="text-secondary">{strings.home.startOverline}</Text>
      <Text variant="h3">Подберём программу</Text>
      <Text variant="body-s">Персональный подбор скоро будет доступен. Сейчас можно посмотреть разделы приложения.</Text>
      <Button label="Открыть раздел подбора" onPress={()=>router.push('/programs')} testID="shell-home-programs"/>
    </Card>
    <View style={{gap:t.space[3]}}>
      <Text variant="overline" color="text-secondary">{strings.home.directions}</Text>
      <HorizontalRow testID="home-directions-row">{PUBLIC_DIRECTIONS.map(d=><DirectionTile key={d.id} direction={d} onPress={()=>router.push({pathname:'/programs',params:{direction:d.id}})}/>)}</HorizontalRow>
    </View>
    <View style={{gap:t.space[3]}}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
        <Text variant="overline" color="text-secondary">{strings.home.popular}</Text>
        <Button kind="ghost" label={strings.home.all} onPress={()=>router.push('/programs')}/>
      </View>
      <PopularPlaceholders/>
    </View>
    <Card>
      <View style={{flexDirection:'row',alignItems:'center',gap:t.space[3]}}>
        <Icon name="chat" color={t.color.primary}/>
        <View style={{flex:1}}>
          <Text variant="label">Остались вопросы?</Text>
          <Text variant="body-s" color="text-secondary">Вита, ИИ-консультант Student Agency.</Text>
        </View>
      </View>
      <Button kind="secondary" label="Спросить Виту" onPress={()=>router.push('/vita')}/>
    </Card>
    <Text variant="caption" color="text-secondary">Версия в разработке. Реальные заявки пока не принимаются.</Text>
  </Screen>;
}

export function PublicPrograms() {
  const t=useTheme(),router=useRouter();
  const params=useLocalSearchParams<{direction?:string}>();
  const [direction,setDirection]=useState<string|undefined>(PUBLIC_DIRECTIONS.some(d=>d.id===params.direction)?params.direction:undefined);
  const [query,setQuery]=useState('');
  const [student,setStudent]=useState(false);
  return <Screen>
    <Text variant="h1" role="header">Подбор</Text>
    <Card style={{borderLeftWidth:4,borderLeftColor:t.color.primary,gap:t.space[2]}}>
      <Text variant="h3">Подберём программу</Text>
      <Text variant="body-s" color="text-secondary">Персональный подбор ещё подключается.</Text>
      <Button label="Посмотреть анкету подбора" onPress={()=>router.push('/fit')}/>
    </Card>
    <Text variant="overline" color="text-secondary">Все программы</Text>
    <SearchBox value={query} onChange={setQuery} label="Страна, работа, программа…" testID="shell-catalog-search"/>
    <HorizontalRow testID="shell-catalog-filters">
      <Chip label="Все" selected={!direction} onPress={()=>setDirection(undefined)}/>
      {PUBLIC_DIRECTIONS.map(d=><Chip key={d.id} label={d.title} selected={direction===d.id} onPress={()=>setDirection(direction===d.id?undefined:d.id)}/>)}
      <Chip label="Для студентов" selected={student} onPress={()=>setStudent(!student)}/>
    </HorizontalRow>
    <StatusCard message="Актуальный каталог программ и персональный подбор ещё не подключены."/>
    {(direction||query||student)?<Button kind="secondary" label="Сбросить фильтры" onPress={()=>{setDirection(undefined);setQuery('');setStudent(false)}}/>:null}
  </Screen>;
}

export function PublicCabinet() {
  const t=useTheme(),router=useRouter();
  return <Screen>
    <View testID="shell-cabinet-guest" style={{alignItems:'center',gap:t.space[4],marginTop:t.space[10]}}>
      <View style={{width:72,height:72,borderRadius:36,alignItems:'center',justifyContent:'center',backgroundColor:t.color['primary-soft']}}><Icon name="user" size={32} color={t.color.primary}/></View>
      <Text variant="h1" role="header" style={{textAlign:'center'}}>Личный кабинет</Text>
      <Text color="text-secondary" style={{textAlign:'center'}}>Здесь будут ваши анкеты, заявки, уведомления и статусы оформления.</Text>
    </View>
    <Button label="Войти" onPress={()=>router.push('/login')}/>
    <Text variant="caption" color="text-secondary" style={{textAlign:'center'}}>Авторизация ещё не подключена.</Text>
    <Card><Text variant="overline" color="text-secondary">Мои заявки</Text><Text>Вход и история заявок пока недоступны.</Text></Card>
  </Screen>;
}

type VitaTurn = { id: string; from: 'me' | 'vita'; text: string };
type VitaHistory = { sessionId: string; turns: VitaTurn[]; pending: { id: string; text: string } | null };
const VITA_HISTORY_KEY = 'student-agency/app-vita/v1';
const vitaWeb = createVitaWeb();
const newVitaHistory=():VitaHistory=>({sessionId:'sa-app-'+freshVitaId(),turns:[],pending:null});
function restoreVitaHistory():VitaHistory {
  try {
    const raw=globalThis.sessionStorage?.getItem(VITA_HISTORY_KEY);
    if(raw){
      const x=JSON.parse(raw) as VitaHistory;
      if(/^sa-app-[a-zA-Z0-9-]{16,80}$/.test(x.sessionId)&&Array.isArray(x.turns)&&x.turns.length<=60&&x.turns.every(m=>typeof m.id==='string'&&['me','vita'].includes(m.from)&&typeof m.text==='string'&&m.text.length<=16000)&&(!x.pending||(typeof x.pending.id==='string'&&typeof x.pending.text==='string'&&x.pending.text.length<=2000))) return x;
    }
  } catch { /* memory-only when storage is disabled */ }
  return newVitaHistory();
}
function saveVitaHistory(value:VitaHistory){try {globalThis.sessionStorage?.setItem(VITA_HISTORY_KEY,JSON.stringify(value));}catch{/* memory-only */}}
export function PublicVita() {
  const t=useTheme();
  const [history,setHistory]=useState<VitaHistory|null>(null),[draft,setDraft]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const current=useRef<VitaHistory|null>(null),active=useRef<AbortController|null>(null),scroll=useRef<ScrollViewInstance>(null);
  const update=(value:VitaHistory)=>{current.current=value;saveVitaHistory(value);setHistory(value);};
  useEffect(()=>{
    const hydrate=setTimeout(()=>{try{const h=restoreVitaHistory();current.current=h;setHistory(h);if(h.pending)setError('Ответ не подтверждён. Можно повторить запрос.');}catch{setError('Не удалось создать безопасную сессию чата.');}},0);
    return ()=>{clearTimeout(hydrate);active.current?.abort();active.current=null;};
  },[]);
  const ask=async(retry=false)=>{
    const h=current.current;if(!h||active.current)return;
    const value=retry?h.pending?.text:draft.trim();if(!value||value.length>2000)return;
    // Never automatically resubmit failed requests. Explicit retry keeps the original message ID.
    let id:string;try{id=retry&&h.pending?h.pending.id:freshVitaId();}catch{setError('Не удалось создать сообщение.');return;}
    const pending={id,text:value};const next:VitaHistory={...h,pending,turns:retry?h.turns:[...h.turns,{id,from:'me',text:value}].slice(-60) as VitaTurn[]};
    const controller=new AbortController();active.current=controller;update(next);setDraft('');setError('');setBusy(true);
    try{
      const output=await vitaWeb.send(value,h.sessionId,id,controller.signal);
      if(active.current!==controller)return;
      update({...next,pending:null,turns:[...next.turns,{id:id+'-reply',from:'vita',text:output}].slice(-60) as VitaTurn[]});
    }catch{if(active.current===controller)setError('Не удалось получить ответ Виты. Повторите запрос или начните новый чат.');}
    finally{if(active.current===controller){active.current=null;setBusy(false);}}
  };
  const reset=()=>{if(active.current)return;try{update(newVitaHistory());setDraft('');setError('');}catch{setError('Не удалось создать новую сессию.');}};
  const disabled=!history||busy||!draft.trim()||!!history.pending;
  return <Screen scroll={false} footer={<View testID="shell-vita-composer" style={{flexDirection:'row',gap:8,alignItems:'center'}}>
    <TextInput testID="shell-vita-input" multiline numberOfLines={1} autoComplete="off" importantForAutofill="no" blurOnSubmit={true} value={draft} onChangeText={v=>setDraft(v.slice(0,2000))} editable={!!history&&!busy&&!history.pending} accessibilityLabel="Сообщение Вите" placeholder="Написать Вите…" placeholderTextColor={t.color['text-secondary']} maxFontSizeMultiplier={MAX_FONT_SCALE} onSubmitEditing={()=>{if(!disabled)void ask();}} style={[t.type('body'),{flex:1,minHeight:TOUCH_MIN,maxHeight:TOUCH_MIN*2,borderRadius:TOUCH_MIN/2,paddingHorizontal:16,paddingVertical:10,color:t.color.text,backgroundColor:t.color['surface-sunken'],borderWidth:1.5,borderColor:t.color['border-strong']}]}/>
    <Pressable testID="shell-vita-send" disabled={disabled} accessibilityRole="button" accessibilityLabel="Отправить сообщение" accessibilityState={{disabled}} onPress={()=>void ask()} style={{width:TOUCH_MIN,height:TOUCH_MIN,borderRadius:TOUCH_MIN/2,backgroundColor:disabled?t.color['surface-sunken']:t.color.primary,alignItems:'center',justifyContent:'center'}}><Icon name="send" size={20} color={disabled?t.color['text-secondary']:t.color['on-primary']}/></Pressable>
  </View>}>
    <View style={{gap:2}}><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text variant="h1" role="header">Вита</Text>{!busy&&history?<Button kind="ghost" label="Новый чат" onPress={reset} testID="shell-vita-new"/>:null}</View><Text variant="body-s" color="text-secondary">ИИ-консультант Student Agency</Text><Text variant="caption" color="text-secondary">Версия в разработке. Не отправляйте документы и контактные данные.</Text></View>
    <ScrollView ref={scroll} style={{flex:1}} contentContainerStyle={{gap:10,paddingVertical:8}} onContentSizeChange={()=>scroll.current?.scrollToEnd({animated:true})} accessibilityLiveRegion="polite">
      <View style={{alignSelf:'flex-start',maxWidth:'85%',padding:12,borderRadius:18,backgroundColor:t.color.surface,borderWidth:1,borderColor:t.color.border}}><Text variant="body-s">Здравствуйте! Чем могу помочь? Спросите о программах Student Agency.</Text></View>
      {history?.turns.map(m=><View key={m.id} testID={m.from==='vita'?'shell-vita-reply':'shell-vita-user'} style={{alignSelf:m.from==='me'?'flex-end':'flex-start',maxWidth:'85%',padding:12,borderRadius:18,backgroundColor:m.from==='me'?t.color.primary:t.color.surface,borderWidth:m.from==='me'?0:1,borderColor:t.color.border}}><Text color={m.from==='me'?'on-primary':'text'}>{m.text}</Text></View>)}
      {busy?<Text variant="body-s" color="text-secondary" testID="shell-vita-thinking">Вита отвечает…</Text>:null}
      {error?<View accessibilityRole="alert"><Text variant="body-s">{error}</Text>{history?.pending&&!busy?<Button kind="secondary" label="Повторить запрос" onPress={()=>void ask(true)} testID="shell-vita-retry"/>:null}</View>:null}
    </ScrollView>
  </Screen>;
}

export function PublicFaq() {
  const [query,setQuery]=useState(''),[category,setCategory]=useState('');
  const router=useRouter();
  return <InfoScreen title="Частые вопросы">
    <SearchBox value={query} onChange={setQuery} label="Поиск по вопросам" testID="shell-faq-search"/>
    <HorizontalRow testID="shell-faq-categories">{['Все','Программы','Документы','Оформление','Приложение'].map(c=><Chip key={c} label={c} selected={c==='Все'?!category:category===c} onPress={()=>setCategory(c==='Все'?'':c)}/>)}</HorizontalRow>
    <StatusCard message="Проверенная база вопросов и ответов подключается."/>
    <Button kind="secondary" icon="headset" label="Связаться с менеджером" onPress={()=>router.push('/contact')}/>
  </InfoScreen>;
}

export function PublicDirections() {
  const router=useRouter(),t=useTheme();
  return <InfoScreen title="Программы и направления">
    <View style={{gap:t.space[3]}}>{PUBLIC_DIRECTIONS.map(d=><PlaceholderCard key={d.id} direction={d}/>)}</View>
    <Button kind="secondary" label="Все программы" onPress={()=>router.push('/programs')}/>
  </InfoScreen>;
}

export function PublicFit() {
  return <InfoScreen title="Подбор программы">
    <Card><Text variant="overline" color="text-secondary">Шаг 1 из 4</Text><Text variant="h3">Ваша анкета для подбора</Text><Text variant="body-s">Возраст · статус студента · язык · период поездки.</Text></Card>
    <StatusCard message="Индивидуальный подбор ещё не подключён. Ответы пока не собираются."/>
  </InfoScreen>;
}

export function PublicMore() {
  const router = useRouter();
  return <Screen fill>
    <Text variant="h1" role="header">Ещё</Text>
    <ListGroup fill>{MORE_SECTIONS.map(s => <ListRow fill key={s.id} icon={s.icon} title={strings.more[s.id].title}
      subtitle={s.id === 'questionnaire' ? 'Мои анкеты · подключается' : strings.more[s.id].text} onPress={() => router.push(s.href)} testID={`more-${s.id}`} />)}</ListGroup>
  </Screen>;
}

export function PublicPending({ title, message, tab = false }: { title: string; message: string; tab?: boolean }) {
  if (tab) return <Screen><Text variant="h1" role="header">{title}</Text><StatusCard message={message} /></Screen>;
  return <InfoScreen title={title}><StatusCard message={message} /></InfoScreen>;
}

export function PublicAbout() {
  const router = useRouter();
  const t = useTheme();
  return <InfoScreen title="О Student Agency">
    <Card style={{ gap: t.space[2] }}><Icon name="info" color={t.color.primary} />
      <Text variant="h3">Student Agency</Text>
      <Text>Приложение для работы, стажировок и обучения за границей.</Text>
      <Text variant="body-s" color="text-secondary">Каталог и сервисы ещё подключаются.</Text>
    </Card>
    <Button label="На главную" kind="secondary" onPress={() => router.replace('/')} />
  </InfoScreen>;
}

export function pendingScreen(title: string, message: string, tab = false): ComponentType {
  function PendingScreen() { return <PublicPending title={title} message={message} tab={tab} />; }
  return PendingScreen;
}

export function withPublicShell(mock: ComponentType, real: ComponentType): ComponentType {
  return isPublicShell ? real : mock;
}

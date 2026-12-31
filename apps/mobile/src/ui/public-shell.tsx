import { useRouter, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { SIDEBAR_MIN_WIDTH } from '@/navigation/tabs';
import { type Direction } from '@/data/schemas';
import { DirectionTile } from '@/ui/program';
import { isPublicShell } from '@/config/public-shell';
import { filterPublicPrograms, programStatusText, usePublicCatalog, type PublicProgram } from '@/data/integration/publicCatalog';
import { createVitaWeb, freshVitaId } from '@/services/vita-web';
import { browserVitaStorage, createVitaHistoryStore, VITA_HISTORY_KEY, type VitaHistory, type VitaTurn } from '@/services/vita-history';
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

function PlaceholderCard({ direction, program }: { direction: Direction; program?: PublicProgram }) {
  const t = useTheme();
  const acc = t.accent(direction.accent);
  const router = useRouter();
  return <Card style={{flex:1,padding:t.space[3]}} onPress={() => program?router.push({pathname:'/info/program',params:{slug:program.slug}}):router.push({pathname:'/programs',params:{direction:direction.id,q:'',student:''}})} accessibilityLabel={program?program.title:direction.title + '. Программы подключаются'}>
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
    {program?<><Text variant="h3">{program.title}</Text><Text variant="body-s" color="text-secondary">{program.countries.join(', ')||'Международная программа'}</Text><Badge tone="neutral" label={programStatusText(program)}/>{program.requestOnly?<Badge tone="info" label="По запросу"/>:null}</>:<><Text variant="h3">Каталог подключается</Text><Text variant="body-s" color="text-secondary">Ожидаем данные каталога</Text><Badge tone="neutral" label="Подключается"/></>}
  </Card>;
}

function PopularPlaceholders({programs}:{programs:PublicProgram[]|null}) {
  const t=useTheme();
  const wide=useWindowDimensions().width>=SIDEBAR_MIN_WIDTH;
  const items=[PUBLIC_DIRECTIONS[1],PUBLIC_DIRECTIONS[0],PUBLIC_DIRECTIONS[2]];
  const featured=programs?programs.filter(p=>p.featured&&!p.requestOnly&&p.status==='recruiting').slice(0,3):null;
  const fallback:Direction={id:'all',title:'Программа',accent:'blue'};
  const cards=featured?featured.map(p=><View key={p.slug} style={wide?{flex:1,minWidth:0}:{width:250,flexShrink:0}}><PlaceholderCard direction={PUBLIC_DIRECTIONS.find(d=>p.directions.some(x=>x===d.id))??fallback} program={p}/></View>):items.map(d=><View key={d.id} style={wide?{flex:1,minWidth:0}:{width:250,flexShrink:0}}><PlaceholderCard direction={d}/></View>);
  if(featured&&featured.length===0)return <Text color="text-secondary">Сейчас нет программ для подборки.</Text>;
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
  const catalog=usePublicCatalog();
  return <Screen>
    <View style={{gap:2}}>
      <Text variant="body-s" color="text-secondary">Student Agency</Text>
      <Text variant="h1" role="header">{strings.home.title}</Text>
    </View>
    <Card style={{borderLeftWidth:4,borderLeftColor:t.color.primary,gap:t.space[3]}}>
      <Text variant="overline" color="text-secondary">{strings.home.startOverline}</Text>
      <Text variant="h3">Подберём программу</Text>
      <Text variant="body-s">Персональный подбор скоро будет доступен. Сейчас можно посмотреть разделы приложения.</Text>
      <Button label="Открыть раздел подбора" onPress={()=>router.push({pathname:'/programs',params:{direction:'',q:'',student:''}})} testID="shell-home-programs"/>
    </Card>
    <View style={{gap:t.space[3]}}>
      <Text variant="overline" color="text-secondary">{strings.home.directions}</Text>
      <HorizontalRow testID="home-directions-row">{PUBLIC_DIRECTIONS.map(d=><DirectionTile key={d.id} direction={d} onPress={()=>router.push({pathname:'/programs',params:{direction:d.id,q:'',student:''}})}/>)}</HorizontalRow>
    </View>
    <View style={{gap:t.space[3]}}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
        <Text variant="overline" color="text-secondary">{catalog.data?'Из каталога':strings.home.popular}</Text>
        <Button kind="ghost" label={strings.home.all} onPress={()=>router.push({pathname:'/programs',params:{direction:'',q:'',student:''}})}/>
      </View>
      {catalog.error&&!catalog.data?<Card><Text>Каталог временно недоступен.</Text><Button kind="secondary" label="Повторить" onPress={catalog.retry}/></Card>:<PopularPlaceholders programs={catalog.data?.programs??null}/>}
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
  const params=useLocalSearchParams<{direction?:string;q?:string;student?:string}>();
  const catalog=usePublicCatalog();
  const selectedDirection=PUBLIC_DIRECTIONS.find(d=>d.id===params.direction);
  const direction=selectedDirection?.id;
  const query=typeof params.q==='string'?params.q.slice(0,80):'';
  const student=params.student==='1';
  const setDirection=(value?:string)=>router.setParams({direction:value??''});
  const setQuery=(value:string)=>router.setParams({q:value});
  const setStudent=(value:boolean)=>router.setParams({student:value?'1':''});
  return <Screen>
    <Text variant="h1" role="header">Подбор</Text>
    <Card style={{borderLeftWidth:4,borderLeftColor:t.color.primary,gap:t.space[2]}}>
      <Text variant="h3">Подберём программу</Text>
      <Text variant="body-s" color="text-secondary">Персональный подбор ещё подключается.</Text>
      <Button label="Посмотреть анкету подбора" onPress={()=>router.push('/fit')}/>
    </Card>
    <Text variant="overline" color="text-secondary">{selectedDirection?`Направление: ${selectedDirection.title}`:'Все программы'}</Text>
    <SearchBox value={query} onChange={setQuery} label="Страна, работа, программа…" testID="shell-catalog-search"/>
    <HorizontalRow testID="shell-catalog-filters">
      <Chip label="Все" selected={!direction} onPress={()=>setDirection(undefined)}/>
      {PUBLIC_DIRECTIONS.map(d=><Chip key={d.id} label={d.title} selected={direction===d.id} onPress={()=>setDirection(direction===d.id?undefined:d.id)}/>)}
      <Chip label="Для студентов" selected={student} onPress={()=>setStudent(!student)}/>
    </HorizontalRow>
    {catalog.loading?<Card><Text>Загружаем каталог программ…</Text></Card>:catalog.error&&!catalog.data?<Card><Text>Каталог временно недоступен.</Text><Button kind="secondary" label="Повторить" onPress={catalog.retry}/></Card>:catalog.data?<View testID="shell-catalog-results" style={{gap:t.space[3]}}>{catalog.error?<Text variant="caption" color="text-secondary">Не удалось обновить каталог. Показаны последние загруженные данные.</Text>:null}{(()=>{const programs=filterPublicPrograms(catalog.data.programs,{direction,query,studentsOnly:student});return <><Text variant="body-s" color="text-secondary">Программы: {programs.length}</Text>{programs.length?programs.map(p=><Card key={p.slug} accessibilityLabel={p.title} onPress={()=>router.push({pathname:'/info/program',params:{slug:p.slug}})}><Text variant="h3">{p.title}</Text><Text variant="body-s" color="text-secondary">{p.countries.join(', ')||'Международная программа'}</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}><Badge tone="neutral" label={programStatusText(p)}/>{p.requestOnly?<Badge tone="info" label="По запросу"/>:null}</View></Card>):<Text color="text-secondary">По этим фильтрам программ нет.</Text>}</>;})()}</View>:null}
    {(direction||query||student)?<Button kind="secondary" label="Сбросить фильтры" onPress={()=>router.setParams({direction:'',q:'',student:''})}/>:null}
  </Screen>;
}

export function PublicCatalogDetail(){
  const router=useRouter(),params=useLocalSearchParams<{slug?:string}>(),catalog=usePublicCatalog();
  const p=catalog.data?.programs.find(x=>x.slug===params.slug);
  return <InfoScreen title={p?.title??'Программа'} fallback="/programs">
    {catalog.loading?<Text>Загружаем программу…</Text>:catalog.error&&!catalog.data?<><Text>Каталог временно недоступен.</Text><Button label="Повторить" onPress={catalog.retry}/></>:p?<><Card><Text variant="body-s" color="text-secondary">{p.countries.join(', ')||'Международная программа'}</Text><Badge tone="neutral" label={programStatusText(p)}/>{p.lastChecked?<Text variant="caption" color="text-secondary">Статус в базе проверен: {p.lastChecked}</Text>:<Text variant="caption" color="text-secondary">Дата проверки статуса не указана.</Text>}{p.requestOnly?<Badge tone="info" label="По запросу"/>:null}</Card><Text color="text-secondary">Условия и доступность конкретных вакансий уточняются. Заявки здесь пока не принимаются.</Text><Button label="Спросить Виту" onPress={()=>router.push('/vita')}/></>:<Text>Программа не найдена в каталоге.</Text>}
  </InfoScreen>;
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

const vitaWeb = createVitaWeb();
export function PublicVita() {
  const t=useTheme();
  const [history,setHistory]=useState<VitaHistory|null>(null),[draft,setDraft]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[storageWarning,setStorageWarning]=useState(false);
  const current=useRef<VitaHistory|null>(null),active=useRef<AbortController|null>(null),scroll=useRef<ScrollViewInstance>(null),storage=useRef<ReturnType<typeof createVitaHistoryStore>|null>(null);
  const update=(value:VitaHistory)=>{current.current=value;setStorageWarning(!(storage.current?.save(value)??false));setHistory(value);};
  useEffect(()=>{
    const sync=()=>{if(active.current)return;try{const store=storage.current??createVitaHistoryStore(browserVitaStorage('localStorage'),browserVitaStorage('sessionStorage'),()=> 'sa-app-'+freshVitaId());storage.current=store;const h=store.restore();current.current=h;setHistory(h);setStorageWarning(!store.isPersistent());setError(h.pending?'Ответ не подтверждён. Можно повторить запрос.':'');}catch{setError('Не удалось создать безопасную сессию чата.');}};
    const hydrate=setTimeout(sync,0);const onStorage=(e:StorageEvent)=>{if(e.key===VITA_HISTORY_KEY)sync();};globalThis.addEventListener?.('storage',onStorage);
    return ()=>{clearTimeout(hydrate);globalThis.removeEventListener?.('storage',onStorage);active.current?.abort();active.current=null;};
  },[]);
  const ask=async(retry=false)=>{
    const h=current.current;if(!h||active.current)return;
    const value=retry?h.pending?.text:draft.trim();if(!value||value.length>2000)return;
    // Never automatically resubmit failed requests. Explicit retry keeps the original message ID.
    let id:string;try{id=retry&&h.pending?h.pending.id:freshVitaId();}catch{setError('Не удалось создать сообщение.');return;}
    const pending={id,text:value};const next:VitaHistory={...h,pending,turns:retry?h.turns:[...h.turns,{id,from:'me',text:value}] as VitaTurn[]};
    const controller=new AbortController();active.current=controller;update(next);setDraft('');setError('');setBusy(true);
    try{
      const output=await vitaWeb.send(value,h.sessionId,id,controller.signal);
      if(active.current!==controller)return;
      update({...next,pending:null,turns:[...next.turns,{id:id+'-reply',from:'vita',text:output}] as VitaTurn[]});
    }catch{if(active.current===controller)setError('Не удалось получить ответ Виты. Повторите запрос или продолжите разговор.');}
    finally{if(active.current===controller){active.current=null;setBusy(false);}}
  };
  const skipRetry=()=>{const h=current.current;if(!active.current&&h?.pending){update({...h,pending:null});setError('');}};
  const disabled=!history||busy||!draft.trim()||!!history.pending;
  return <Screen scroll={false} footer={<View testID="shell-vita-composer" style={{flexDirection:'row',gap:8,alignItems:'center'}}>
    <TextInput testID="shell-vita-input" multiline numberOfLines={1} autoComplete="off" importantForAutofill="no" blurOnSubmit={true} value={draft} onChangeText={v=>setDraft(v.slice(0,2000))} editable={!!history&&!busy&&!history.pending} accessibilityLabel="Сообщение Вите" placeholder="Написать Вите…" placeholderTextColor={t.color['text-secondary']} maxFontSizeMultiplier={MAX_FONT_SCALE} onSubmitEditing={()=>{if(!disabled)void ask();}} style={[t.type('body'),{flex:1,minHeight:TOUCH_MIN,maxHeight:TOUCH_MIN*2,borderRadius:TOUCH_MIN/2,paddingHorizontal:16,paddingVertical:10,color:t.color.text,backgroundColor:t.color['surface-sunken'],borderWidth:1.5,borderColor:t.color['border-strong']}]}/>
    <Pressable testID="shell-vita-send" disabled={disabled} accessibilityRole="button" accessibilityLabel="Отправить сообщение" accessibilityState={{disabled}} onPress={()=>void ask()} style={{width:TOUCH_MIN,height:TOUCH_MIN,borderRadius:TOUCH_MIN/2,backgroundColor:disabled?t.color['surface-sunken']:t.color.primary,alignItems:'center',justifyContent:'center'}}><Icon name="send" size={20} color={disabled?t.color['text-secondary']:t.color['on-primary']}/></Pressable>
  </View>}>
    <View style={{gap:2}}><Text variant="h1" role="header">Вита</Text><Text variant="body-s" color="text-secondary">ИИ-консультант Student Agency</Text><Text variant="caption" color="text-secondary">Версия в разработке. Переписка сохраняется в этом браузере. Не отправляйте документы и контакты.</Text>{storageWarning?<Text variant="caption" color="text-secondary">Постоянное хранилище недоступно: история может потеряться после закрытия страницы.</Text>:null}</View>
    <ScrollView ref={scroll} style={{flex:1}} contentContainerStyle={{gap:10,paddingVertical:8}} onContentSizeChange={()=>scroll.current?.scrollToEnd({animated:true})} accessibilityLiveRegion="polite">
      <View style={{alignSelf:'flex-start',maxWidth:'85%',padding:12,borderRadius:18,backgroundColor:t.color.surface,borderWidth:1,borderColor:t.color.border}}><Text variant="body-s">Здравствуйте! Чем могу помочь? Спросите о программах Student Agency.</Text></View>
      {history?.turns.map(m=><View key={m.id} testID={m.from==='vita'?'shell-vita-reply':'shell-vita-user'} style={{alignSelf:m.from==='me'?'flex-end':'flex-start',maxWidth:'85%',padding:12,borderRadius:18,backgroundColor:m.from==='me'?t.color.primary:t.color.surface,borderWidth:m.from==='me'?0:1,borderColor:t.color.border}}><Text color={m.from==='me'?'on-primary':'text'}>{m.text}</Text></View>)}
      {busy?<Text variant="body-s" color="text-secondary" testID="shell-vita-thinking">Вита отвечает…</Text>:null}
      {error?<View accessibilityRole="alert"><Text variant="body-s">{error}</Text>{history?.pending&&!busy?<View style={{gap:6}}><Button kind="secondary" label="Повторить запрос" onPress={()=>void ask(true)} testID="shell-vita-retry"/><Button kind="ghost" label="Продолжить разговор" onPress={skipRetry} testID="shell-vita-skip"/></View>:null}</View>:null}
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
    <Button kind="secondary" label="Все программы" onPress={()=>router.push({pathname:'/programs',params:{direction:'',q:'',student:''}})}/>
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

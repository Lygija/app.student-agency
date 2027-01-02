import {isPublicShell} from '@/config/public-shell';
import {Card,Text} from '@/ui';
import {InfoScreen} from '@/ui/info';
import DirectCallPanel from '@/ui/direct-call-panel';
export default function DirectCallScreen(){return <InfoScreen title="Видеоконсультация" fallback="/">{isPublicShell?<DirectCallPanel/>:<Card><Text>Закрытый пилот доступен в веб-приложении.</Text></Card>}</InfoScreen>;}

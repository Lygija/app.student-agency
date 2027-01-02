import { Card, Text } from '@/ui';
/** WebRTC via the installed web app is the first supported channel. Native media implementation is a separate step. */
export default function ConsultationMeeting({id:_id,role:_role,getAccessToken:_getAccessToken,onComplete:_onComplete}:{id:string;role:'client'|'administrator';getAccessToken:()=>string|null;onComplete:()=>void}){return <Card><Text>Видеозвонок доступен в веб-версии приложения. Нативный режим подключается отдельно.</Text></Card>;}

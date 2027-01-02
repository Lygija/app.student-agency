export type MediaSession={id:string;state:string;token?:string;iceServers?:RTCIceServer[]};
export type MeetingAPI={dial(slug:string):Promise<MediaSession>; call(id:string,action:string,data?:unknown,guestToken?:string):Promise<any>};
export type MediaControlState='on'|'off'|'unavailable';
export type RemoteVideoState='waiting'|'visible'|'off'|'unavailable';
export type MediaState={microphone:MediaControlState;camera:MediaControlState;speaker:MediaControlState};
export class CallClient {constructor(opts:{api:MeetingAPI;role:'owner'|'guest';localVideo:HTMLVideoElement;remoteVideo:HTMLVideoElement;onState:(status:string)=>void;onError:(e:unknown)=>void;onMediaState?:(state:MediaState)=>void;onRemoteVideoState?:(state:RemoteVideoState)=>void;iceServers?:RTCIceServer[];media?:()=>Promise<MediaStream>});session:MediaSession|null;dial(slug:string):Promise<MediaSession>;accept(session:MediaSession):Promise<void>;step():Promise<void>;hangup():Promise<void>;getMediaState():MediaState;getRemoteVideoState():RemoteVideoState;toggle(kind:'audio'|'video'):void;toggleSpeaker():Promise<void>;release():void;}

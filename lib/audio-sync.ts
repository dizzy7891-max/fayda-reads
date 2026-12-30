export const audioFavoriteKey="fayda_audio_v41_favorites",audioPlaylistKey="fayda_audio_v41_playlist";
export const audioKey=(key:string,userId:string|null)=>userId?key+":"+userId:key;
export function cleanAudioIds(value:unknown):string[]{return Array.isArray(value)?[...new Set(value.filter((x):x is string=>typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)))].slice(0,500):[];}

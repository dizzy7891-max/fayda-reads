import {createClient,type SupabaseClient} from "@supabase/supabase-js";
import {supabaseConfig,configurationMessage} from "./supabase-config";
let client:SupabaseClient|null=null;
// Lazy singleton: importing this module never constructs a client without credentials.
export function getSupabase():SupabaseClient{
 if(!supabaseConfig)throw new Error(configurationMessage);
 if(!client)client=createClient(supabaseConfig.url,supabaseConfig.key);
 return client;
}

"use client";
import {useInterfaceLanguage} from "./InterfaceLanguage";
export function useReportLanguage(){
 const {language,tr}=useInterfaceLanguage();
 const locale=language==="ar"?"ar":language==="en"?"en-GB":"fr-FR";
 return {language,tr,locale};
}

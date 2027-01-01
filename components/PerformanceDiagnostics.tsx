"use client";
import {useState} from "react";
import {useInterfaceLanguage} from "./InterfaceLanguage";
import styles from "./FaydaHome.module.css";
type Snapshot={ttfb:number;dom:number|null;loaded:number|null;resources:number;bytes:number;unknown:number};
export default function PerformanceDiagnostics(){
 const {tr}=useInterfaceLanguage();
 const [data,setData]=useState<Snapshot|null>(null),[unavailable,setUnavailable]=useState(false);
 function measure(){
  const nav=performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming|undefined;
  if(!nav){setUnavailable(true);return;}
  const resources=performance.getEntriesByType("resource") as PerformanceResourceTiming[];
  const entries=[nav,...resources];
  setData({ttfb:Math.round(nav.responseStart-nav.startTime),dom:nav.domContentLoadedEventEnd>0?Math.round(nav.domContentLoadedEventEnd):null,loaded:nav.loadEventEnd>0?Math.round(nav.loadEventEnd):null,resources:resources.length,bytes:entries.reduce((sum,r)=>sum+(r.transferSize||0),0),unknown:entries.filter(r=>!r.transferSize).length});
  setUnavailable(false);
 }
 const ms=(n:number|null)=>n===null?"—":n+" ms";
 return <details className={styles.mobileHelp}><summary>{tr("Diagnostic de performance","Performance diagnostics","تشخيص الأداء")}</summary>
 <p>{tr("Mesure locale de l’ouverture du document et des ressources observées depuis. Aucun envoi au serveur ; ce n’est pas une mesure Lighthouse ni une facture Vercel.","Local measurement of document loading and resources observed since then. Nothing is sent to a server; this is not a Lighthouse report or Vercel bill.","قياس محلي لتحميل الصفحة والموارد المرصودة منذ ذلك الحين. لا تُرسل أي بيانات إلى الخادم.")}</p>
 <button className={styles.secondary} onClick={measure}>{tr("Mesurer maintenant","Measure now","قياس الآن")}</button>
 {unavailable&&<p role="status">{tr("Mesures indisponibles sur ce navigateur.","Measurements unavailable in this browser.","القياسات غير متاحة في هذا المتصفح.")}</p>}
 {data&&<dl aria-live="polite"><dt>TTFB</dt><dd>{ms(data.ttfb)}</dd><dt>DOMContentLoaded</dt><dd>{ms(data.dom)}</dd><dt>{tr("Chargement complet","Full load","اكتمال التحميل")}</dt><dd>{ms(data.loaded)}</dd><dt>{tr("Ressources observées","Observed resources","الموارد المرصودة")}</dt><dd>{data.resources}</dd><dt>{tr("Transfert mesurable","Measurable transfer","حجم النقل القابل للقياس")}</dt><dd>{(data.bytes/1024).toFixed(1)} KiB</dd><dt>{tr("Entrées à transfert nul ou non exposé","Zero or unexposed transfer entries","عناصر بلا حجم نقل ظاهر")}</dt><dd>{data.unknown}</dd></dl>}
 </details>;
}

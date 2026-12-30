// Default is the existing FaydaReads production domain. Override when the domain changes.
export function siteUrl(){try{const u=new URL(process.env.NEXT_PUBLIC_SITE_URL||"https://fayda-reads-1ynw.vercel.app");if(u.protocol==="https:"&&!u.username&&!u.password)return u.origin;}catch{}return "https://fayda-reads-1ynw.vercel.app";}

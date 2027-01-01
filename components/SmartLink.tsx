"use client";
import Link from "next/link";
import type {ComponentProps} from "react";
import {useMobile} from "./MobileProvider";
export default function SmartLink(props:ComponentProps<typeof Link>){
 const mobile=useMobile();
 return <Link {...props} prefetch={mobile.ready&&!mobile.dataSaver&&props.prefetch===true}/>;
}

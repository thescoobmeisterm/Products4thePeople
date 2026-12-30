import test from "node:test";
import assert from "node:assert/strict";
import { createAdminAuth, readCookie, originAllowed, trackingToken, verifyTrackingToken, publicTrackingView } from "../server/admin-auth.ts";
const email="owner@example.test", password="fixture-only-long-password";
test("admin sessions require configured credentials, reject wrong password, no default",()=>{
 const auth=createAdminAuth();
 assert.equal(auth.login(email,password,email,"","ip").status,"unavailable");
 assert.equal(auth.login(email,"wrong",email,password,"ip").status,"denied");
 const result=auth.login("OWNER@example.test",password,email,password,"ip");
 assert.equal(result.status,"ok");
 assert.equal(auth.verify(result.token,email)?.email,email);
 assert.equal(auth.verify(result.token,"other@example.test"),null);
});
test("sessions are opaque, expire, and revoke",()=>{
 let now=1000;const auth=createAdminAuth(()=>now);
 const one=auth.login(email,password,email,password,"ip");
 assert.match(one.token,/^[A-Za-z0-9_-]{43}$/);
 assert.equal(auth.verify("x".repeat(43),email),null);
 auth.logout(one.token); assert.equal(auth.verify(one.token,email),null);
 const two=auth.login(email,password,email,password,"ip");
 now+=two.maxAge;
 assert.equal(auth.verify(two.token,email),null);
 const three=auth.login(email,password,email,password,"ip");
 auth.revokeAll();assert.equal(auth.verify(three.token,email),null);
});
test("failed sign-in attempts are individually throttled and recover after window",()=>{
 let now=0;const auth=createAdminAuth(()=>now);
 for(let i=0;i<8;i++) assert.equal(auth.login(email,"wrong",email,password,"ip").status,"denied");
 assert.equal(auth.login(email,password,email,password,"ip").status,"limited");
 assert.equal(auth.login(email,password,email,password,"other-ip").status,"ok");
 now+=15*60*1000+1;
 assert.equal(auth.login(email,password,email,password,"ip").status,"ok");
});
test("cookie and CSRF origin validation",()=>{
 assert.equal(readCookie("first=x; __Host-p4tp_admin=abc; third=y","__Host-p4tp_admin"),"abc");
 assert.equal(readCookie("x=1","missing"),undefined);
 const origins=new Set(["https://products4thepeople.com"]);
 assert.equal(originAllowed("https://products4thepeople.com",origins),true);
 assert.equal(originAllowed("https://products4thepeople.com.attacker.test",origins),false);
 assert.equal(originAllowed(undefined,origins),false);
});
test("tracking token bound to exact order and secret; private values excluded",()=>{
 const secret="fixture-secret-longer-than-thirty-two-characters";
 assert.equal(trackingToken("abc","short"),null);
 const token=trackingToken("abc",secret);
 assert.equal(verifyTrackingToken("abc",token,secret),true);
 assert.equal(verifyTrackingToken("other",token,secret),false);
 assert.equal(verifyTrackingToken("abc","bad",secret),false);
 const view=publicTrackingView({id:"abc",status:"Shipped",carrier:"Carrier",email:"private@example.test",address:"private",stripeSessionId:"private",trackingUrl:"javascript:invalid"});
 assert.equal(view.status,"Shipped");
 assert.equal("email" in view,false);
 assert.equal("address" in view,false);
 assert.equal("stripeSessionId" in view,false);
 assert.equal(view.trackingUrl,undefined);
});

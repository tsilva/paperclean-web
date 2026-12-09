import { afterEach, expect, it, vi } from "vitest";
import { NextRequest, NextFetchEvent } from "next/server";
vi.mock("@/lib/env",()=>({featureFlags:{clerk:false}}));
afterEach(()=>{vi.unstubAllEnvs();vi.resetModules();});
it("disables external callbacks, conversion and payments before local authentication",async()=>{
 vi.stubEnv("PAPERCLEAN_LOCAL_VAULT","1");const {default:proxy}=await import("../proxy");
 for(const path of ["/api/stripe/checkout","/api/webhooks/clerk","/api/webhooks/stripe","/api/internal/jobs/id/work","/api/jobs","/api/jobs/id/confirm"]){
  const result=await proxy(new NextRequest("http://127.0.0.1:3000"+path,{method:"POST"}),{} as NextFetchEvent);
  expect(result?.status).toBe(503);
 }
 const result=await proxy(new NextRequest("http://127.0.0.1:3000/api/uploads/presign",{method:"POST"}),{} as NextFetchEvent);expect(result?.status).toBe(200);
});
it("preserves the ordinary unconfigured proxy behavior",async()=>{
 vi.stubEnv("PAPERCLEAN_LOCAL_VAULT",undefined);const {default:proxy}=await import("../proxy");
 const result=await proxy(new NextRequest("http://127.0.0.1:3000/api/stripe/checkout",{method:"POST"}),{} as NextFetchEvent);expect(result?.status).toBe(200);
});

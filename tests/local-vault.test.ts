import { afterEach, describe, expect, it, vi } from "vitest";
import { createVaultPool, validateDatabaseSession } from "../lib/db/vault-pool.mjs";
import { validateClerkSession, CLERK_PLACEHOLDER, clerkRequestAllowed } from "../lib/auth/vault-session.mjs";
import { createVaultStorage, validateStorageSession } from "../lib/storage/vault-storage.mjs";
const common = {NODE_ENV:"development",NODE_USE_ENV_PROXY:"1",HTTP_PROXY:"http://fake:session@127.0.0.1:8283",HTTPS_PROXY:"http://fake:session@127.0.0.1:8283"};
const dbEnv = {...common,PAPERCLEAN_DATABASE_TRANSPORT:"agent-vault",PAPERCLEAN_DATABASE_CONNECTION:"paperclean_database_public_placeholder",PAPERCLEAN_DATABASE_BASE_URL:"http://127.0.0.1:17701/"};
const storageEnv={...common,PAPERCLEAN_STORAGE_TRANSPORT:"agent-vault",PAPERCLEAN_STORAGE_TOKEN:"paperclean_storage_public_placeholder",PAPERCLEAN_STORAGE_BASE_URL:"http://127.0.0.1:17702/"};
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();vi.resetModules();});
describe("opt-in Vault transport",()=>{
 it("fails closed for raw keys, hosted runs, bypasses and transport overrides",()=>{
  expect(validateDatabaseSession(dbEnv)).toContain("17701");
  expect(validateStorageSession(storageEnv)).toContain("17702");
  for(const patch of [{NODE_ENV:"production"},{VERCEL:"1"},{NO_PROXY:"*"},{NODE_TLS_REJECT_UNAUTHORIZED:"0"},{HTTP_PROXY:"http://127.0.0.1:8283"}]){
    expect(()=>validateDatabaseSession({...dbEnv,...patch})).toThrow();expect(()=>validateStorageSession({...storageEnv,...patch})).toThrow();
  }
  expect(()=>validateDatabaseSession({...dbEnv,DATABASE_URL:"fake-secret"})).toThrow();
  expect(()=>validateStorageSession({...storageEnv,R2_SECRET_ACCESS_KEY:"fake-secret"})).toThrow();
 });
 it("uses Clerk Development placeholders and only authentication reads",()=>{
  expect(validateClerkSession({...common,PAPERCLEAN_CLERK_TRANSPORT:"agent-vault",CLERK_SECRET_KEY:CLERK_PLACEHOLDER,
    CLERK_API_URL:"http://localhost:17702",PAPERCLEAN_STORAGE_BASE_URL:"http://127.0.0.1:17702/",NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:"pk_test_"+Buffer.from("fixture.clerk.accounts.dev$").toString("base64")})).toBe(true);
  vi.stubEnv("CLERK_API_URL","http://localhost:17702");const headers=new Headers({Authorization:`Bearer ${CLERK_PLACEHOLDER}`});
  expect(clerkRequestAllowed(new URL("http://localhost:17702/v1/jwks"),"GET",headers)).toBe(true);
  for(const path of ["/v1/users/user_fixture","/v1/users","/v1/users/user_fixture/oauth_access_tokens/google","/v1/jwks?extra=1"])
    expect(clerkRequestAllowed(new URL(path,"http://localhost:17702"),"GET",headers)).toBe(false);
 });
 it("serializes a transaction and permits rollback after SQL rejection",async()=>{
  const requests: {sql?:string;sequence?:number}[]=[];
  vi.stubGlobal("fetch",vi.fn(async(url,init)=>{const body=JSON.parse(init.body);requests.push(body);
   if(String(url).endsWith("/open"))return Response.json({ok:true,connection:"a".repeat(48)});
   return Response.json(body.sql==="bad"?{ok:false,code:"23505"}:{ok:true,fields:[],rows:[]});}));
  const pool=createVaultPool(dbEnv.PAPERCLEAN_DATABASE_BASE_URL,()=>validateDatabaseSession(dbEnv));
  const client=await pool.connect();await client.query("begin");await expect(client.query("bad")).rejects.toThrow("details withheld");await client.query("rollback");client.release();await pool.end();
  expect(requests.filter(x=>x.sql).map(x=>x.sql)).toEqual(["begin","bad","rollback"]);
  expect(requests.filter(x=>x.sequence!==undefined).map(x=>x.sequence)).toEqual([0,1,2,3]);
 });
 it("never retries an ambiguous write or returns provider bodies",async()=>{
  const send=vi.fn().mockResolvedValueOnce(Response.json({ok:true,connection:"a".repeat(48)})).mockResolvedValue(new Response("fake-private-diagnostic",{status:503}));vi.stubGlobal("fetch",send);
  const pool=createVaultPool(dbEnv.PAPERCLEAN_DATABASE_BASE_URL,()=>validateDatabaseSession(dbEnv));const client=await pool.connect();
  await expect(client.query("insert into fixture values (1)")).rejects.toThrow("not retried");await expect(client.query("select 1")).rejects.toThrow("no further dispatch");expect(send).toHaveBeenCalledTimes(2);client.release();await pool.end();
 });
 it("binds PDF upload length and rejects unreviewed capability hosts",async()=>{
  const send=vi.fn().mockResolvedValue(Response.json({url:"https://unrelated.invalid/file",headers:{"Content-Type":"application/pdf"}}));vi.stubGlobal("fetch",send);
  await expect(createVaultStorage(storageEnv).signUpload({key:"accounts/a/uploads/b.pdf",mimeType:"application/pdf",bytes:23})).rejects.toThrow("Invalid local storage capability");
  expect(JSON.parse(send.mock.calls[0][1].body).bytes).toBe(23);
  expect(send.mock.calls[0][1].headers["Paperclean-Storage-Token"]).toBe("paperclean_storage_public_placeholder");
 });
});

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as userRoute from "@/app/api/admin/users/[id]/route";
import * as usersRoute from "@/app/api/admin/users/route";
import * as meRoute from "@/app/api/me/route";
import { getDb } from "@/lib/db";
import { demo, newEmail, PASSWORD, register, Visitor } from "./client";

type Account = Awaited<ReturnType<typeof register>>;
let admin: Account;
let customer: Account;

const code = async (response: Response) => (await response.json()).error?.code;
const findUser = (id: string) => getDb().user.findUnique({ where: { id } });

beforeAll(async () => {
  await getDb().user.deleteMany();
  await getDb().rateLimit.deleteMany();
  admin = await register("Admin Tes");
  customer = await register("Customer Tes");
  await getDb().user.update({ where: { id: admin.id }, data: { role: "ADMIN" } });
});

afterAll(() => getDb().$disconnect());

describe("daftar dan masuk", () => {
  it("T-42: role dan is_demo dari browser tidak pernah dipakai", async () => {
    for (const extra of [{ role: "ADMIN" }, { isDemo: true }]) {
      const email = newEmail();
      await new Visitor().auth("/sign-up/email", { name: "Penyusup", email, password: PASSWORD, ...extra });
      const user = await getDb().user.findUnique({ where: { email } });
      if (user) expect(user).toMatchObject({ role: "CUSTOMER", isDemo: false });
    }
  });

  it.each([
    ["password pendek", { password: "pendek" }],
    ["nama kosong", { name: "   " }],
    ["nama terlalu panjang", { name: "a".repeat(81) }],
    ["alamat akun demo", { email: "Admin@demo.example.com" }],
  ])("menolak %s", async (_, change) => {
    const body = { name: "Tes", email: newEmail(), password: PASSWORD, ...change };
    const response = await new Visitor().auth("/sign-up/email", body);
    expect(response.status).toBe(400);
    expect(await getDb().user.count({ where: { email: body.email.toLowerCase(), isDemo: false } })).toBe(0);
  });

  it("menjawab sama untuk password salah dan email yang tidak terdaftar", async () => {
    const attempt = async (email: string) => {
      const response = await new Visitor().auth("/sign-in/email", { email, password: "password-yang-salah" });
      return [response.status, await response.json()];
    };
    expect(await attempt(customer.email)).toEqual(await attempt(newEmail()));
  });

  it("menyimpan password dalam bentuk hash", async () => {
    const account = await getDb().account.findFirstOrThrow({ where: { userId: customer.id } });
    expect(account.password).toBeTruthy();
    expect(account.password).not.toContain(PASSWORD);
  });

  it("membatasi percobaan masuk menjadi 5 per menit", async () => {
    const visitor = new Visitor();
    const statuses = [];
    for (let i = 0; i < 6; i++) {
      statuses.push((await visitor.auth("/sign-in/email", { email: newEmail(), password: "salah-sekali-ini" })).status);
    }
    expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
  });

  it("mencabut sesi saat keluar", async () => {
    const { visitor } = await register();
    const { cookie } = visitor;
    await visitor.auth("/sign-out");
    visitor.cookie = cookie;
    expect((await visitor.call(meRoute.GET, "GET")).status).toBe(401);
  });
});

describe("akun demo", () => {
  it("T-62: setiap pengunjung mendapat akun customer sendiri", async () => {
    const [first, second] = await Promise.all([demo("customer"), demo("customer")]);
    const ids = await Promise.all(
      [first, second].map(async (visitor) => (await (await visitor.call(meRoute.GET, "GET")).json()).data.id),
    );
    expect(ids[0]).toBeTruthy();
    expect(ids[0]).not.toBe(ids[1]);
  });

  it("admin demo dibuat sekali walau dibuka bersamaan", async () => {
    const visitors = await Promise.all([demo("admin"), demo("admin"), demo("admin")]);
    for (const visitor of visitors) expect((await visitor.call(usersRoute.GET, "GET")).status).toBe(200);
    expect(await getDb().user.count({ where: { role: "ADMIN", isDemo: true } })).toBe(1);
  });

  it("menolak permintaan demo dari situs lain", async () => {
    const response = await new Visitor().auth("/demo/admin", {}, { origin: "https://jahat.example" });
    expect(response.status).toBe(403);
  });

  it("tidak bisa mengubah atau menghapus profil", async () => {
    for (const visitor of [await demo("customer"), await demo("admin")]) {
      expect(await code(await visitor.call(meRoute.PATCH, "PATCH", { body: { name: "Baru" } }))).toBe("DEMO_READ_ONLY");
      expect(await code(await visitor.call(meRoute.DELETE, "DELETE", { body: { password: "x" } }))).toBe("DEMO_READ_ONLY");
    }
  });

  it.each(["/update-user", "/list-sessions", "/revoke-sessions", "/delete-user", "/change-password"])(
    "endpoint bawaan %s ditutup",
    async (path) => {
      expect((await (await demo("admin")).auth(path, { name: "Baru" })).status).toBe(404);
    },
  );

  it("T-61: data pribadi disamarkan dan pencarian dimatikan", async () => {
    const visitor = await demo("admin");
    const list = await visitor.call(usersRoute.GET, "GET", { path: `/api/admin/users?q=${customer.email}` });
    const text = await list.text();
    expect(JSON.parse(text).data.total).toBeGreaterThan(1);
    expect(text).not.toContain("example.org");
    expect(text).not.toContain("Customer Tes");
    const one = await visitor.call(userRoute.GET, "GET", { params: { id: customer.id } });
    expect((await one.json()).data).toMatchObject({ name: "C***", email: "t***@***" });
  });
});

describe("/api/me", () => {
  it("GET membaca, PATCH mengubah nama saja", async () => {
    const { visitor, id } = await register("Lama");
    expect((await (await visitor.call(meRoute.GET, "GET")).json()).data).toMatchObject({ id, name: "Lama" });
    const response = await visitor.call(meRoute.PATCH, "PATCH", { body: { name: " Baru ", role: "ADMIN" } });
    expect((await response.json()).data).toMatchObject({ name: "Baru", role: "CUSTOMER" });
  });

  it("DELETE butuh password yang benar", async () => {
    const { visitor, id } = await register();
    expect((await visitor.call(meRoute.DELETE, "DELETE", { body: { password: "salah" } })).status).toBe(400);
    expect(await findUser(id)).not.toBeNull();
    expect((await visitor.call(meRoute.DELETE, "DELETE", { body: { password: PASSWORD } })).status).toBe(204);
    expect(await findUser(id)).toBeNull();
    expect(await getDb().session.count({ where: { userId: id } })).toBe(0);
  });

  it("membatasi tebakan password saat menghapus akun", async () => {
    const { visitor } = await register();
    const results = [];
    for (let i = 0; i < 6; i++) {
      results.push((await visitor.call(meRoute.DELETE, "DELETE", { body: { password: "salah" } })).status);
    }
    expect(results).toEqual([400, 400, 400, 400, 400, 429]);
  });

  it("menolak pengunjung, asal lain, dan isi yang rusak", async () => {
    expect((await new Visitor().call(meRoute.GET, "GET")).status).toBe(401);
    for (const origin of ["https://jahat.example", null]) {
      const response = await customer.visitor.call(meRoute.PATCH, "PATCH", { body: { name: "X" }, origin });
      expect(response.status).toBe(403);
    }
    expect(await code(await customer.visitor.call(meRoute.PATCH, "PATCH"))).toBe("VALIDATION_ERROR");
  });
});

describe("/api/admin/users", () => {
  it("POST, GET, PUT, dan DELETE", async () => {
    const { visitor } = admin;
    const body = { name: "Baru", email: newEmail().toUpperCase(), password: PASSWORD };
    const created = await visitor.call(usersRoute.POST, "POST", { body });
    expect(created.status).toBe(201);
    const { data } = await created.json();
    expect(data).toMatchObject({ email: body.email.toLowerCase(), role: "CUSTOMER" });
    expect(data).not.toHaveProperty("password");
    const params = { id: data.id };

    const login = await new Visitor().auth("/sign-in/email", { email: data.email, password: PASSWORD });
    expect(login.status).toBe(200);
    expect(await code(await visitor.call(usersRoute.POST, "POST", { body }))).toBe("EMAIL_TAKEN");

    const list = await visitor.call(usersRoute.GET, "GET", { path: `/api/admin/users?q=${data.email}` });
    expect((await list.json()).data).toMatchObject({ total: 1, items: [{ id: data.id }] });

    expect((await visitor.call(userRoute.PUT, "PUT", { params, body: { name: "Kurang role" } })).status).toBe(400);
    const updated = await visitor.call(userRoute.PUT, "PUT", { params, body: { name: "Ganti", role: "ADMIN" } });
    expect((await updated.json()).data).toMatchObject({ name: "Ganti", role: "ADMIN" });

    expect((await visitor.call(userRoute.DELETE, "DELETE", { params })).status).toBe(204);
    expect((await visitor.call(userRoute.GET, "GET", { params })).status).toBe(404);
    expect((await visitor.call(userRoute.DELETE, "DELETE", { params })).status).toBe(404);
  });

  it("admin tidak bisa mengubah atau menghapus akunnya sendiri", async () => {
    const params = { id: admin.id };
    const put = await admin.visitor.call(userRoute.PUT, "PUT", { params, body: { name: "X", role: "CUSTOMER" } });
    expect(put.status).toBe(409);
    expect((await admin.visitor.call(userRoute.DELETE, "DELETE", { params })).status).toBe(409);
  });

  it("role yang dicabut langsung berlaku di sesi yang masih aktif", async () => {
    const { visitor, id } = await register();
    await getDb().user.update({ where: { id }, data: { role: "ADMIN" } });
    expect((await visitor.call(usersRoute.GET, "GET")).status).toBe(200);
    await getDb().user.update({ where: { id }, data: { role: "CUSTOMER" } });
    expect((await visitor.call(usersRoute.GET, "GET")).status).toBe(403);
  });
});

// Dibaca dari folder, jadi endpoint admin baru otomatis ikut diuji.
describe("semua endpoint /api/admin", async () => {
  const modules = import.meta.glob<Record<string, unknown>>("../../src/app/api/admin/**/route.ts");
  const endpoints = (
    await Promise.all(
      Object.entries(modules).map(async ([file, load]) =>
        Object.entries(await load())
          .filter(([method]) => /^(GET|POST|PUT|PATCH|DELETE)$/.test(method))
          .map(([method, handler]) => ({ name: `${method} ${file.split("/app")[1]}`, method, handler })),
      ),
    )
  ).flat();

  it("ditemukan", () => expect(endpoints.length).toBeGreaterThanOrEqual(5));

  it.each(endpoints)("T-41: $name menolak pengunjung dan customer", async ({ method, handler }) => {
    const options = { params: { id: admin.id } };
    expect((await new Visitor().call(handler, method, options)).status).toBe(401);
    expect((await customer.visitor.call(handler, method, options)).status).toBe(403);
  });

  it.each(endpoints.filter(({ method }) => method !== "GET"))(
    "T-60: $name menolak admin demo",
    async ({ method, handler }) => {
      const visitor = await demo("admin");
      const before = await getDb().user.count();
      const response = await visitor.call(handler, method, { params: { id: customer.id }, body: {} });
      expect(await code(response)).toBe("DEMO_READ_ONLY");
      expect(await getDb().user.count()).toBe(before);
    },
  );
});

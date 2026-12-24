import { getAuth } from "@/lib/auth";

// Daftar, masuk, keluar, dan masuk demo ditangani Better Auth.
const handler = (request: Request) => getAuth().handler(request);

export { handler as GET, handler as POST };

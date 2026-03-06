// import { db } from './db';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import { publicProcedure, router } from './trpc';
 
const appRouter = router({
  /*userList: publicProcedure
    .query(async () => {
      // Retrieve users from a datasource, this is an imaginary database
      const users = await db.user.findMany();
      return users;
    }),*/


});


export type AppRouter = typeof appRouter;

const server = createHTTPServer({
  router: appRouter,
});

console.log("tRPC server is running on http://localhost:3000");
server.listen(3000);
    
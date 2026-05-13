import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import { connectDB } from '@/lib/db/mongoose';
import User from '@/lib/db/models/User';
import Membership from '@/lib/db/models/Membership';

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider !== 'google') return false;
      await connectDB();

      let dbUser = await User.findOne({ email: user.email });
      if (!dbUser) {
        dbUser = await User.create({
          name: user.name,
          email: user.email,
          image: user.image,
          google_id: account.providerAccountId,
        });
      } else if (!dbUser.google_id) {
        dbUser.google_id = account.providerAccountId;
        await dbUser.save();
      }
      return true;
    },

    async jwt({ token, user, account, trigger }) {
      if (account && user) {
        token.userId = user.id;
        token.email = user.email;
      }

      // If we don't have a messId yet, or we're forcing an update, check the DB
      if (!token.messId || trigger === 'update') {
        await connectDB();
        
        const query = token.email ? { email: token.email } : { _id: token.userId };
        if (query.email || query._id) {
          const dbUser = await User.findOne(query).lean();
          
          if (dbUser) {
            token.userId = String(dbUser._id);
            token.email = dbUser.email;
            token.messId = dbUser.current_mess_id ? String(dbUser.current_mess_id) : undefined;

            if (dbUser.current_mess_id) {
              const membership = await Membership.findOne({
                user_id: dbUser._id,
                mess_id: dbUser.current_mess_id,
                is_active: true,
              }).lean();
              token.role = membership?.role ?? 'member';
            }
          }
        }
      }
      return token;
    },

    async session({ session, token }) {
      session.user.id = token.userId as string;
      session.user.messId = token.messId as string | undefined;
      session.user.role = token.role as 'admin' | 'member' | undefined;
      return session;
    },
  },
  pages: {
    signIn: '/login',
  },
});

import cron from 'node-cron';
import { CommentStatus, Role } from '../../generated/prisma/enums';
import { prisma } from './prisma';


export const deleteRejectedComments = async () => {
    cron.schedule('*/10 * * * *', async () => {

       try {
           const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
           const deletedComments = await prisma.comment.deleteMany({
               where: {
                   status: CommentStatus.REJECTED,
                   createdAt: { 
                    lt: oneHourAgo
                 },
                   commenter: {
                       role: Role.USER
                   },
               }
           });


           if (deletedComments.count > 0) {
               console.log(`
                Cron: Deleted ${deletedComments.count} rejected comments older than 1 hour
                `);
           }
       } catch (error) {

            console.log("Cron: Failed to delete rejected comments", error);
       }

       console.log("Rejected Comment Delete cron schedule (every 10 minutes)");
    });
}
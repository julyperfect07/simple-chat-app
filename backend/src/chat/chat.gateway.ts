import { ConnectedSocket, MessageBody, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway, WebSocketServer,  } from '@nestjs/websockets';
import { ChatService } from './chat.service';
import {Socket , Server} from 'socket.io'

interface MessageData {
  roomId : string
  peerId : string
}



@WebSocketGateway({cors : {origin : "*"}})
export class ChatGateway implements OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;
  private activeUser = new Map<string, MessageData>()
  
  constructor(private readonly chatService: ChatService) {

    
  }
  @SubscribeMessage('join-room')
    handleJoinRoom(@ConnectedSocket() client  : Socket , @MessageBody() data : MessageData) {
        const {roomId, peerId} = data
        client.join(roomId)
        client.to(roomId).emit("user-connected", {peerId})

        this.activeUser.set(client.id , data)
        
    } 
    handleDisconnect(@ConnectedSocket() client : Socket ) {
      const userData = this.activeUser.get(client.id)
      if(userData) {
        const {roomId , peerId} = userData

        this.server.to(roomId).emit("user-disconnected" , {peerId})

        this.activeUser.delete(client.id)
      }
    }
}

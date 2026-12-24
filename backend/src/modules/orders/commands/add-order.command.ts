export interface AddOrderCommand {
  orderId: string;
  senderName: string;
  recieverName: string;
  amount: string;
  notes?: string;
}

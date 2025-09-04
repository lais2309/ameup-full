
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Star, MessageSquare } from "lucide-react";
import { SupplierReview } from "@/components/event-simulator/types/reviewTypes";

interface CompletedEventsReviewsProps {
  reviews: SupplierReview[];
}

export const CompletedEventsReviews = ({ reviews }: CompletedEventsReviewsProps) => {
  const [reviewList, setReviewList] = useState<SupplierReview[]>(reviews);
  const [replyText, setReplyText] = useState<string>("");
  const [activeReviewId, setActiveReviewId] = useState<string | null>(null);
  const { toast } = useToast();

  const toggleReply = (reviewId: string) => {
    if (activeReviewId === reviewId) {
      setActiveReviewId(null);
    } else {
      setActiveReviewId(reviewId);
      setReplyText("");
    }
  };

  const submitReply = (reviewId: string) => {
    if (replyText.trim() === "") {
      toast({
        title: "Erro",
        description: "A resposta não pode estar vazia.",
        variant: "destructive"
      });
      return;
    }
    
    setReviewList(reviewList.map(review => 
      review.id === reviewId ? { ...review, replied: true } : review
    ));
    
    setActiveReviewId(null);
    setReplyText("");
    
    toast({
      title: "Resposta enviada",
      description: "Sua resposta foi enviada com sucesso."
    });
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, index) => (
      <Star
        key={index}
        className={`h-4 w-4 ${
          index < rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
        }`}
      />
    ));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <MessageSquare className="h-5 w-5" />
        <h3 className="text-lg font-semibold">Avaliações de Eventos Finalizados</h3>
      </div>
      
      {reviewList.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-500">Nenhuma avaliação disponível.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {reviewList.map((review) => (
            <Card key={review.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-base">{review.clientName}</CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-sm text-gray-500">{review.eventName}</p>
                      <Badge variant="outline" className="text-xs">
                        Pedido #{review.orderId?.split('-')[1]}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1 mb-1">
                      {renderStars(review.rating)}
                    </div>
                    <p className="text-sm text-gray-500">{new Date(review.date).toLocaleDateString('pt-BR')}</p>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent>
                <div className="bg-gray-50 p-3 rounded-md mb-3">
                  <p className="text-sm">{review.comment}</p>
                </div>
                
                {review.replied && activeReviewId !== review.id && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-green-600 flex items-center gap-1">
                      <MessageSquare className="h-4 w-4" />
                      Respondido
                    </span>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => toggleReply(review.id)}
                    >
                      Nova resposta
                    </Button>
                  </div>
                )}
                
                {!review.replied && activeReviewId !== review.id && (
                  <div className="flex justify-end">
                    <Button 
                      variant="outline"
                      size="sm"
                      onClick={() => toggleReply(review.id)}
                      className="flex items-center gap-2"
                    >
                      <MessageSquare className="h-4 w-4" />
                      Responder
                    </Button>
                  </div>
                )}
                
                {activeReviewId === review.id && (
                  <div className="space-y-3">
                    <Textarea
                      placeholder="Digite sua resposta..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      rows={3}
                    />
                    <div className="flex justify-end space-x-2">
                      <Button 
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveReviewId(null)}
                      >
                        Cancelar
                      </Button>
                      <Button 
                        size="sm"
                        onClick={() => submitReply(review.id)}
                        className="flex items-center gap-2"
                      >
                        <MessageSquare className="h-4 w-4" />
                        Enviar resposta
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

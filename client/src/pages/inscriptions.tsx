import { useQuery } from "@tanstack/react-query";
import { type Inscription } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { AspectRatio } from "@/components/ui/aspect-ratio";

export default function Inscriptions() {
  const { data: inscriptions = [], isLoading } = useQuery<Inscription[]>({
    queryKey: ["/api/wallets/1/inscriptions"],
  });

  if (isLoading) {
    return <div>Loading inscriptions...</div>;
  }

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">My Inscriptions</h1>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {inscriptions.map((inscription) => (
          <Card key={inscription.id}>
            <CardContent className="p-4">
              <AspectRatio ratio={1}>
                <img
                  src={inscription.content}
                  alt={inscription.metadata?.title || "Inscription"}
                  className="rounded-lg object-cover w-full h-full"
                />
              </AspectRatio>
              <div className="mt-2 text-sm font-medium">
                {inscription.metadata?.title}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

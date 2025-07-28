import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ACTIVITIES } from "@/lib/constants";

export default function ActivityOverview() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Players by Activity</CardTitle>
        </CardHeader>
        <CardContent className="animate-pulse">
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-12 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const activityCounts = (stats as any)?.playersByActivity || [];

  return (
    <Card>
      <CardHeader>  
        <CardTitle>Players by Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activityCounts.map((item: any) => {
            const activity = ACTIVITIES[item.activity as keyof typeof ACTIVITIES];
            return (
              <div 
                key={item.activity}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">{activity.emoji}</span>
                  <span className="font-medium text-gray-900">{activity.label}</span>
                </div>
                <span className="bg-academy-blue text-white px-3 py-1 rounded-full text-sm font-medium">
                  {item.count}
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

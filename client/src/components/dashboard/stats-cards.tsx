import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Users, CheckCircle, AlertTriangle, DollarSign } from "lucide-react";

export default function StatsCards() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-16 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const statItems = [
    {
      title: "Total Players",
      value: (stats as any)?.totalPlayers || 0,
      icon: Users,
      iconBg: "bg-academy-blue bg-opacity-10",
      iconColor: "text-academy-blue",
    },
    {
      title: "Active Subscriptions", 
      value: (stats as any)?.activeSubscriptions || 0,
      icon: CheckCircle,
      iconBg: "bg-green-100",
      iconColor: "text-green-600",
    },
    {
      title: "Pending Payments",
      value: `$${parseFloat((stats as any)?.pendingPayments || '0').toLocaleString()}`,
      icon: AlertTriangle,
      iconBg: "bg-red-100",
      iconColor: "text-academy-red",
    },
    {
      title: "Monthly Revenue",
      value: `$${parseFloat((stats as any)?.monthlyRevenue || '0').toLocaleString()}`,
      icon: DollarSign,
      iconBg: "bg-green-100",
      iconColor: "text-green-600",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {statItems.map((item, index) => {
        const Icon = item.icon;
        return (
          <Card key={index} className="border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{item.title}</p>
                  <p className="text-3xl font-bold text-gray-900">{item.value}</p>
                </div>
                <div className={`w-12 h-12 ${item.iconBg} rounded-lg flex items-center justify-center`}>
                  <Icon className={`${item.iconColor} h-6 w-6`} />
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

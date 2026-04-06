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
          <Card key={index} className="glass hover-scale overflow-hidden relative border-none bg-white/60">
            <div className={`absolute top-0 right-0 w-24 h-24 -mr-8 -mt-8 rounded-full ${item.iconBg} opacity-20 blur-2xl`}></div>
            <CardContent className="p-6 relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{item.title}</p>
                  <p className="text-4xl font-extrabold text-gray-900 mt-1">{item.value}</p>
                </div>
                <div className={`w-14 h-14 ${item.iconBg} rounded-2xl flex items-center justify-center shadow-sm`}>
                  <Icon className={`${item.iconColor} h-7 w-7`} />
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

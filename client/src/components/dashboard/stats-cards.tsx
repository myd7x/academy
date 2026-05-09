import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Users, CheckCircle, AlertTriangle, DollarSign, GraduationCap, HandCoins, Gift, Clock } from "lucide-react";

export default function StatsCards() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-4">
        {[...Array(8)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4">
              <div className="h-14 bg-gray-200 rounded"></div>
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
      iconBg: "bg-blue-100",
      iconColor: "text-blue-600",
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
      value: `AED ${parseFloat((stats as any)?.pendingPayments || '0').toLocaleString()}`,
      icon: AlertTriangle,
      iconBg: "bg-red-100",
      iconColor: "text-red-600",
    },
    {
      title: "Monthly Revenue",
      value: `AED ${parseFloat((stats as any)?.monthlyRevenue || '0').toLocaleString()}`,
      icon: DollarSign,
      iconBg: "bg-emerald-100",
      iconColor: "text-emerald-600",
    },
    {
      title: "Salary Expenses",
      value: `AED ${parseFloat((stats as any)?.totalSalaryExpenses || '0').toLocaleString()}`,
      icon: GraduationCap,
      iconBg: "bg-indigo-100",
      iconColor: "text-indigo-600",
    },
    {
      title: "Outstanding Salaries",
      value: `AED ${parseFloat((stats as any)?.outstandingSalaries || '0').toLocaleString()}`,
      icon: Clock,
      iconBg: "bg-blue-100",
      iconColor: "text-blue-600",
    },
    {
      title: "Outstanding Advances",
      value: `AED ${parseFloat((stats as any)?.totalAdvancesOutstanding || '0').toLocaleString()}`,
      icon: HandCoins,
      iconBg: "bg-orange-100",
      iconColor: "text-orange-600",
    },
    {
      title: "Total Bonuses",
      value: `AED ${parseFloat((stats as any)?.totalBonuses || '0').toLocaleString()}`,
      icon: Gift,
      iconBg: "bg-teal-100",
      iconColor: "text-teal-600",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4 gap-4">
      {statItems.map((item, index) => {
        const Icon = item.icon;
        return (
          <Card key={index} className="glass hover-scale overflow-hidden relative border-none bg-white/80 shadow-sm">
            <div className={`absolute top-0 right-0 w-24 h-24 -mr-8 -mt-8 rounded-full ${item.iconBg} opacity-30 blur-2xl`}></div>
            <CardContent className="p-5 relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{item.title}</p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-1">{item.value}</p>
                </div>
                <div className={`w-12 h-12 ${item.iconBg} rounded-xl flex items-center justify-center shadow-sm shrink-0 ml-2`}>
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

import { Plus, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import StatsCards from "@/components/dashboard/stats-cards";
import ActivityOverview from "@/components/dashboard/activity-overview";
import RecentActivities from "@/components/dashboard/recent-activities";
import UpcomingRenewals from "@/components/dashboard/upcoming-renewals";
import AddPlayerModal from "@/components/modals/add-player-modal";

export default function Dashboard() {
  const [showAddPlayer, setShowAddPlayer] = useState(false);

  return (
    <>
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 px-8 py-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
          <div className="flex items-center space-x-4">
            <Button 
              onClick={() => setShowAddPlayer(true)}
              className="bg-academy-blue hover:bg-academy-blue-light text-white"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Player
            </Button>
            <div className="relative">
              <Bell className="h-6 w-6 text-gray-400" />
              <span className="absolute -top-2 -right-2 bg-academy-red text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                3
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 p-8">
        <div className="space-y-8">
          <StatsCards />
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <ActivityOverview />
            <RecentActivities />
          </div>
          
          <UpcomingRenewals />
        </div>
      </main>

      <AddPlayerModal 
        open={showAddPlayer}
        onOpenChange={setShowAddPlayer}
      />
    </>
  );
}

import { Link, useLocation } from "wouter";
import { 
  BarChart3, 
  Users, 
  CreditCard, 
  CalendarCheck, 
  Dumbbell, 
  FileBarChart,
  User
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: BarChart3 },
  { name: "Players", href: "/players", icon: Users },
  { name: "Payments", href: "/payments", icon: CreditCard },
  { name: "Sessions", href: "/sessions", icon: CalendarCheck },
  { name: "Activities", href: "/activities", icon: Dumbbell },
  { name: "Reports", href: "/reports", icon: FileBarChart },
];

export default function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="w-64 bg-white shadow-lg border-r border-gray-200 flex flex-col">
      {/* Logo Section */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <img 
            src="/e1-sport-logo.jpg" 
            alt="E1 Sport Champions Academy" 
            className="w-12 h-12 rounded-full object-cover"
          />
          <div>
            <h1 className="text-xl font-bold text-gray-900">E1 Sport</h1>
            <p className="text-sm text-academy-red font-medium">Champions Academy</p>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-4 py-6 space-y-2">
        {navigation.map((item) => {
          const isActive = location === item.href || (item.href === "/dashboard" && location === "/");
          const Icon = item.icon;
          
          return (
            <Link key={item.name} href={item.href}>
              <a className={`
                flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors
                ${isActive 
                  ? 'text-white bg-academy-blue' 
                  : 'text-gray-600 hover:bg-gray-100'
                }
              `}>
                <Icon className="mr-3 h-5 w-5" />
                {item.name}
              </a>
            </Link>
          );
        })}
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-academy-blue rounded-full flex items-center justify-center">
            <User className="h-4 w-4 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900">Admin User</p>
            <p className="text-xs text-gray-500">admin@e1sport.com</p>
          </div>
        </div>
      </div>
    </div>
  );
}

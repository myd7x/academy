import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, Clock, MessageCircle, Users } from "lucide-react";
import { ACTIVITIES } from "@/lib/constants";

const ATTENDANCE_OPTIONS = [
  { value: "present", label: "Present", icon: CheckCircle, color: "text-green-600" },
  { value: "absent", label: "Absent", icon: XCircle, color: "text-red-600" },
  { value: "late", label: "Late", icon: Clock, color: "text-yellow-600" },
  { value: "excused", label: "Excused", icon: MessageCircle, color: "text-blue-600" },
];

const markPlayerAttendanceSchema = z.object({
  sessionDate: z.string().min(1, "Session date is required"),
  sessionTime: z.string().min(1, "Session time is required"),
  attendanceStatus: z.string().min(1, "Attendance status is required"),
  actualStartTime: z.string().optional(),
  actualEndTime: z.string().optional(),
  instructorName: z.string().optional(),
  notes: z.string().optional(),
});

type MarkPlayerAttendanceForm = z.infer<typeof markPlayerAttendanceSchema>;

interface MarkPlayerAttendanceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  player: any;
  onMarkAttendance: (data: MarkPlayerAttendanceForm) => void;
}

export default function MarkPlayerAttendanceModal({ 
  open, 
  onOpenChange, 
  player, 
  onMarkAttendance 
}: MarkPlayerAttendanceModalProps) {
  const form = useForm<MarkPlayerAttendanceForm>({
    resolver: zodResolver(markPlayerAttendanceSchema),
    defaultValues: {
      sessionDate: format(new Date(), 'yyyy-MM-dd'),
      sessionTime: format(new Date(), 'HH:mm'),
      attendanceStatus: "present",
      actualStartTime: format(new Date(), 'HH:mm'),
      actualEndTime: "",
      instructorName: "",
      notes: "",
    },
  });

  const onSubmit = (data: MarkPlayerAttendanceForm) => {
    onMarkAttendance(data);
    onOpenChange(false);
    form.reset();
  };

  if (!player) return null;

  const remainingSessions = player.totalSessionsAllowed - player.sessionsAttended;
  const activity = ACTIVITIES[player.activity as keyof typeof ACTIVITIES];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-gray-900">
            Mark Attendance - {player.fullName}
          </DialogTitle>
          <DialogDescription>
            Record session attendance for this player. This will automatically update their remaining sessions.
          </DialogDescription>
        </DialogHeader>

        {/* Player Info */}
        <div className="bg-gray-50 p-4 rounded-lg mb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
            <div className="flex items-center space-x-3">
              <div className="text-2xl">{activity?.emoji}</div>
              <div>
                <p className="font-medium text-gray-900">{player.fullName}</p>
                <p className="text-sm text-gray-600">{activity?.label}</p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-sm text-gray-600">Sessions Remaining</p>
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4 text-academy-blue" />
                <span className="text-lg font-bold text-academy-blue">
                  {remainingSessions} / {player.totalSessionsAllowed}
                </span>
              </div>
              {remainingSessions <= 3 && (
                <Badge variant="outline" className="mt-1 text-orange-600 border-orange-200">
                  Low Sessions
                </Badge>
              )}
            </div>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Date and Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="sessionDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Session Date *</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="sessionTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Session Time *</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Attendance Status */}
            <FormField
              control={form.control}
              name="attendanceStatus"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Attendance Status *</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select attendance status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ATTENDANCE_OPTIONS.map((option) => {
                        const Icon = option.icon;
                        return (
                          <SelectItem key={option.value} value={option.value}>
                            <div className="flex items-center">
                              <Icon className={`w-4 h-4 mr-2 ${option.color}`} />
                              {option.label}
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Actual Times (Optional) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="actualStartTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Actual Start Time</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="actualEndTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Actual End Time</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Instructor */}
            <FormField
              control={form.control}
              name="instructorName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Instructor Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter instructor name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Notes */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Any additional notes about the session..."
                      className="min-h-[100px]"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Warning for low sessions */}
            {remainingSessions <= 1 && (
              <div className="bg-orange-50 border border-orange-200 p-4 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Clock className="w-5 h-5 text-orange-600" />
                  <p className="text-sm font-medium text-orange-800">
                    {remainingSessions === 0 
                      ? "This player has no remaining sessions. Consider renewal." 
                      : "This player has only 1 session remaining. Consider renewal soon."}
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row justify-end space-y-2 sm:space-y-0 sm:space-x-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                className="bg-academy-blue hover:bg-academy-blue-light text-white w-full sm:w-auto"
              >
                Mark Attendance
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function SettingsLoading() {
  return (
    <div className="space-y-6">
      <div>
        <Skeleton className="h-8 w-64 bg-gux-blue/20" />
        <Skeleton className="h-4 w-96 mt-2 bg-gux-blue/20" />
      </div>

      <div className="space-y-4">
        <div className="flex space-x-2">
          <Skeleton className="h-10 w-24 bg-gux-blue/20" />
          <Skeleton className="h-10 w-24 bg-gux-blue/20" />
        </div>

        <Card className="bg-gux-darkblue border-gux-blue/20">
          <CardHeader>
            <Skeleton className="h-6 w-48 bg-gux-blue/20" />
            <Skeleton className="h-4 w-72 mt-2 bg-gux-blue/20" />
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-6">
              <div className="flex flex-col items-center space-y-4">
                <Skeleton className="h-32 w-32 rounded-full bg-gux-blue/20" />
                <Skeleton className="h-8 w-32 bg-gux-blue/20" />
              </div>

              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-4 w-24 bg-gux-blue/20" />
                    <Skeleton className="h-10 w-full bg-gux-blue/20" />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <Skeleton className="h-10 w-32 bg-gux-blue/20" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

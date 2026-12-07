import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';
import { useEffect, useState } from 'react';

type Activity = { type: string; minutes: number; points: number };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>();
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ activities: Activity[] }>('/api/activities')
      .then((data) => setActivities(data.activities))
      .catch((requestError: Error) => setError(requestError.message));
  }, []);

  if (error) return <CapabilityCard title="Activities" description="Track student activity minutes and points." error={error} />;
  if (activities === undefined) return <CapabilityCard title="Activities" description="Track student activity minutes and points." loading />;
  if (activities.length === 0) return <CapabilityCard title="Activities" description="Track student activity minutes and points." empty="No activities yet." />;

  return <section className="card h-100"><div className="card-body"><h2 className="h4">Activities</h2><p>Track student activity minutes and points.</p><ul className="list-group">{activities.map((activity, index) => <li className="list-group-item" key={index}>{activity.type} - {activity.minutes} minutes - {activity.points} points</li>)}</ul></div></section>;
}

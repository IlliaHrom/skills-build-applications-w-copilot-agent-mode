import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';
import { useEffect, useState } from 'react';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>();
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
      .then((data) => setEntries(data.leaderboard))
      .catch((requestError: Error) => setError(requestError.message));
  }, []);

  if (error) return <CapabilityCard title="Leaderboard" description="Compare team point totals." error={error} />;
  if (entries === undefined) return <CapabilityCard title="Leaderboard" description="Compare team point totals." loading />;
  if (entries.length === 0) return <CapabilityCard title="Leaderboard" description="Compare team point totals." empty="No leaderboard rankings or scores yet." />;

  return <section className="card h-100"><div className="card-body"><h2 className="h4">Leaderboard</h2><p>Compare team point totals.</p><ol className="list-group list-group-numbered">{entries.map((entry) => <li className="list-group-item" key={entry.teamName}>{entry.teamName} - {entry.totalPoints}</li>)}</ol></div></section>;
}

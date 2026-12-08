import React, { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Badge } from "./ui/badge";
import { Megaphone, Calendar, Clock } from "lucide-react";
import { useSession } from "../context/SessionContext";

const NoticeBoardPage = () => {
  const { token } = useOutletContext();
  const { getHeaders, selectedSessionId } = useSession();
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNotices = async () => {
      try {
        const res = await fetch("https://school-erp-7xl9.onrender.com/notices/", {
          headers: getHeaders()
        });
        if (res.ok) {
          const data = await res.json();
          setNotices(data);
        }
      } catch (err) {
        console.error("Failed to fetch notices:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchNotices();
  }, [token, selectedSessionId]);

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Notice Board</h2>
        <p className="text-sm text-slate-500">All announcements for this session.</p>
      </div>

      {loading ? (
        <div className="text-slate-500 py-10 animate-pulse text-center">Loading notices...</div>
      ) : notices.length === 0 ? (
        <Card className="shadow-sm border-slate-200/60 bg-white p-8 text-center">
          <div className="text-slate-500">No notices posted for this session.</div>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2">
          {notices.map(notice => (
            <Card key={notice.id} className="shadow-sm border-slate-200/60 flex flex-col h-full relative overflow-hidden group">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500"></div>
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start gap-4 mb-1">
                  <CardTitle className="text-lg text-slate-800">{notice.title}</CardTitle>
                  <div className="flex items-center gap-1 text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-md shrink-0">
                    <Calendar className="h-3 w-3" />
                    {notice.created_at ? new Date(notice.created_at).toLocaleDateString() : ''}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                <p className="text-sm text-slate-600 whitespace-pre-wrap flex-1">{notice.content}</p>
                <div className="text-xs text-slate-400 mt-4 pt-3 border-t font-medium uppercase tracking-wider flex items-center gap-1">
                  <Megaphone className="h-3 w-3" /> Posted by {notice.author_name}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default NoticeBoardPage;

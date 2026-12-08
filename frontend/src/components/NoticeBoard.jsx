import React, { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Badge } from "./ui/badge";
import { Megaphone, Calendar } from "lucide-react";
import { useSession } from "../context/SessionContext";

const NoticeBoard = () => {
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

  if (loading) {
    return <div className="text-slate-500 animate-pulse text-sm">Loading notice board...</div>;
  }

  if (notices.length === 0) {
    return null;
  }

  return (
    <Card className="shadow-sm border-blue-200/60 bg-blue-50/30 mb-6">
      <CardHeader className="pb-3 border-b border-blue-100/50">
        <CardTitle className="flex items-center gap-2 text-blue-800 text-lg">
          <Megaphone className="h-5 w-5" /> 
          Notice Board
        </CardTitle>
        <CardDescription className="text-blue-600/80">
          Recent announcements and updates.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4 flex flex-col gap-4">
        {notices.slice(0, 1).map(notice => (
          <div key={notice.id} className="bg-white p-4 rounded-lg shadow-sm border border-slate-100 relative overflow-hidden group">
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500"></div>
            <div className="flex justify-between items-start gap-4 mb-2">
              <h4 className="font-semibold text-slate-800">{notice.title}</h4>
              <div className="flex items-center gap-1 text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-md">
                <Calendar className="h-3 w-3" />
                {notice.created_at ? new Date(notice.created_at).toLocaleDateString() : ''}
              </div>
            </div>
            <p className="text-sm text-slate-600 whitespace-pre-wrap">{notice.content}</p>
            <div className="text-[10px] text-slate-400 mt-3 pt-2 border-t font-medium uppercase tracking-wider">
              Posted by {notice.author_name}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default NoticeBoard;

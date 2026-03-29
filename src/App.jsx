import React, { useState, useEffect, useMemo } from 'react';
import { Clock, Trash2, RotateCcw, Globe, Sun, Moon, MapPin, Calendar } from 'lucide-react';

// 主要なタイムゾーンのリスト
const AVAILABLE_ZONES = [
  { tz: 'Asia/Tokyo', label: '東京 (日本)' },
  { tz: 'America/New_York', label: 'ニューヨーク (米国東部)' },
  { tz: 'America/Los_Angeles', label: 'ロサンゼルス (米国太平洋)' },
  { tz: 'America/Chicago', label: 'シカゴ (米国中部)' },
  { tz: 'Europe/London', label: 'ロンドン (英国)' },
  { tz: 'Europe/Paris', label: 'パリ (フランス)' },
  { tz: 'Europe/Berlin', label: 'ベルリン (ドイツ)' },
  { tz: 'Asia/Shanghai', label: '上海 (中国)' },
  { tz: 'Asia/Seoul', label: 'ソウル (韓国)' },
  { tz: 'Asia/Singapore', label: 'シンガポール' },
  { tz: 'Asia/Dubai', label: 'ドバイ (UAE)' },
  { tz: 'Asia/Kolkata', label: 'ムンバイ (インド)' },
  { tz: 'Australia/Sydney', label: 'シドニー (豪州)' },
  { tz: 'Pacific/Honolulu', label: 'ホノルル (ハワイ)' },
  { tz: 'UTC', label: '協定世界時 (UTC)' }
];

// 指定したタイムゾーンでのローカル日時文字列（YYYY-MM-DDTHH:mm）を取得するヘルパー
const getLocalISOString = (date, tz) => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false
  });
  const parts = formatter.formatToParts(date);
  const p = (t) => parts.find(x => x.type === t)?.value;
  let hour = p('hour');
  if (hour === '24') hour = '00'; // ブラウザによる24時表記のブレを補正
  return `${p('year')}-${p('month')}-${p('day')}T${hour}:${p('minute')}`;
};

// ローカル日時文字列を指定したタイムゾーンの絶対時刻（Dateオブジェクト）に変換するヘルパー
const parseInZone = (localString, tz) => {
  let d = new Date(localString);
  // オフセットを推測して調整（最大3回の反復で正確な時刻を特定）
  for (let i = 0; i < 3; i++) {
    const currentLocal = getLocalISOString(d, tz);
    if (currentLocal === localString) break;
    const diff = new Date(localString + "Z").getTime() - new Date(currentLocal + "Z").getTime();
    d = new Date(d.getTime() + diff);
  }
  return d;
};

export default function TimezoneConverter() {
  // ユーザーのローカルタイムゾーンを取得
  const localTimeZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch (e) {
      return 'Asia/Tokyo'; // フォールバック
    }
  }, []);

  // 状態管理
  const [baseZone, setBaseZone] = useState('Asia/Tokyo'); // 基準のタイムゾーンを東京に設定
  const [baseTime, setBaseTime] = useState(new Date());    // 基準となる絶対時刻
  const [isLive, setIsLive] = useState(true);              // 現在時刻と連動しているか
  const [offsetMinutes, setOffsetMinutes] = useState(0);   // スライダーによるオフセット

  const [selectedZones, setSelectedZones] = useState(['Asia/Tokyo', 'UTC']); // デフォルトを東京とUTCに設定

  // 現在時刻と連動している場合、1秒ごとに更新
  useEffect(() => {
    if (!isLive) return;
    const timer = setInterval(() => {
      setBaseTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, [isLive]);

  // 全体の表示時刻（基準時刻 ＋ スライダーのオフセット）
  const displayTime = useMemo(() => {
    return new Date(baseTime.getTime() + offsetMinutes * 60000);
  }, [baseTime, offsetMinutes]);

  // 基準日時のInput用の値（YYYY-MM-DDTHH:mm）
  const baseInputValue = useMemo(() => {
    return getLocalISOString(displayTime, baseZone);
  }, [displayTime, baseZone]);

  // 日時が手動で指定された時の処理
  const handleDateTimeChange = (e) => {
    const localStr = e.target.value;
    if (!localStr) return;
    setIsLive(false);       // 自動更新を停止
    setOffsetMinutes(0);    // スライダーをリセット
    setBaseTime(parseInZone(localStr, baseZone)); // 指定された日時を設定
  };

  // 全てを現在時刻にリセットする処理
  const resetToNow = () => {
    setIsLive(true);
    setOffsetMinutes(0);
    setBaseTime(new Date());
  };

  // タイムゾーンの追加と削除
  const addZone = (e) => {
    const tz = e.target.value;
    if (tz && !selectedZones.includes(tz)) {
      setSelectedZones([...selectedZones, tz]);
    }
    e.target.value = '';
  };

  const removeZone = (tzToRemove) => {
    setSelectedZones(selectedZones.filter(tz => tz !== tzToRemove));
  };

  // スライダーの表記用
  const formatOffset = (minutes) => {
    if (minutes === 0) return '±0時間';
    const sign = minutes > 0 ? '+' : '-';
    const absMins = Math.abs(minutes);
    const hrs = Math.floor(absMins / 60);
    const mins = absMins % 60;
    if (mins === 0) return `${sign}${hrs}時間`;
    return `${sign}${hrs}時間${mins}分`;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* ヘッダー */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="bg-blue-100 p-3 rounded-xl text-blue-600">
              <Globe className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-800">タイムゾーン変換</h1>
              <p className="text-sm text-slate-500">世界中の時間を直感的に比較・計算</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <select
              onChange={addZone}
              className="bg-slate-50 border border-slate-200 text-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              defaultValue=""
            >
              <option value="" disabled>+ 比較する地域を追加</option>
              {AVAILABLE_ZONES.map(({ tz, label }) => (
                <option key={tz} value={tz} disabled={selectedZones.includes(tz)}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </header>

        {/* コントロールパネル（基準設定 ＆ タイムトラベル） */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* 基準タイムゾーンの選択 */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-500" />
                基準のタイムゾーン
              </label>
              <select
                value={baseZone}
                onChange={(e) => {
                  const newZone = e.target.value;
                  setBaseZone(newZone);
                  // 選択した基準がリストになければ追加する
                  if (!selectedZones.includes(newZone)) {
                    setSelectedZones(prev => [newZone, ...prev]);
                  }
                }}
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                {AVAILABLE_ZONES.map(({ tz, label }) => (
                  <option key={tz} value={tz}>{label}</option>
                ))}
              </select>
            </div>

            {/* 基準日時の指定 */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-500" />
                基準となる日時を指定
              </label>
              <input
                type="datetime-local"
                value={baseInputValue}
                onChange={handleDateTimeChange}
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-6 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-500" />
                スライダーで時間を進める / 戻す
              </label>
              <span className={`text-sm font-bold px-3 py-1 rounded-full ${offsetMinutes === 0 ? 'bg-slate-100 text-slate-600' : 'bg-orange-100 text-orange-700'}`}>
                {formatOffset(offsetMinutes)}
              </span>
            </div>
            
            <div className="flex items-center gap-4">
              <span className="text-xs text-slate-400 font-medium">-24h</span>
              <input
                type="range"
                min="-1440"
                max="1440"
                step="15"
                value={offsetMinutes}
                onChange={(e) => {
                  setIsLive(false); // スライダーを動かしたら自動更新を止める
                  setOffsetMinutes(parseInt(e.target.value));
                }}
                className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
              <span className="text-xs text-slate-400 font-medium">+24h</span>
            </div>

            {(!isLive || offsetMinutes !== 0) && (
              <div className="flex justify-center pt-2">
                <button
                  onClick={resetToNow}
                  className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-6 py-2 rounded-full transition-colors font-medium shadow-sm"
                >
                  <RotateCcw className="w-4 h-4" />
                  現在時刻に同期してリセット
                </button>
              </div>
            )}
          </div>
        </div>

        {/* タイムゾーンカードのリスト */}
        <div className="grid gap-4">
          {selectedZones.map((tz) => {
            // 表示用の日付文字列フォーマット（例：3月29日(日)）
            const dateFormatter = new Intl.DateTimeFormat('ja-JP', {
              timeZone: tz, month: 'long', day: 'numeric', weekday: 'short'
            });
            const dateString = dateFormatter.format(displayTime);
            
            // 表示用の時間文字列フォーマット（例：14:30）
            const timeFormatter = new Intl.DateTimeFormat('ja-JP', {
              timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false
            });
            const timeString = timeFormatter.format(displayTime);
            
            // 昼夜の判定 (6:00 - 17:59 は昼)
            const hourFormatter = new Intl.DateTimeFormat('en-US', {
               timeZone: tz, hour: 'numeric', hour12: false
            });
            const hour = parseInt(hourFormatter.format(displayTime), 10);
            const isDaytime = hour >= 6 && hour < 18;
            
            // 状態判定
            const isBase = tz === baseZone;
            const isLocal = tz === localTimeZone;
            const zoneInfo = AVAILABLE_ZONES.find(z => z.tz === tz);
            const label = zoneInfo ? zoneInfo.label : tz;

            return (
              <div 
                key={tz} 
                className={`group relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 rounded-2xl border transition-all ${
                  isBase ? 'bg-blue-50/40 border-blue-300 shadow-md ring-1 ring-blue-100' : 'bg-white border-slate-100 shadow-sm hover:shadow-md'
                }`}
              >
                <div className="flex items-start gap-4 mb-4 sm:mb-0">
                  <div className={`p-3 rounded-full mt-1 ${isDaytime ? 'bg-amber-100 text-amber-500' : 'bg-indigo-100 text-indigo-500'}`}>
                    {isDaytime ? <Sun className="w-6 h-6" /> : <Moon className="w-6 h-6" />}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 flex-wrap">
                      {label}
                      {isBase && (
                        <span className="text-xs font-medium bg-blue-500 text-white px-2 py-0.5 rounded-md flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> 基準
                        </span>
                      )}
                      {!isBase && isLocal && (
                        <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md flex items-center gap-1">
                          現在地
                        </span>
                      )}
                    </h3>
                    <p className="text-slate-500 font-medium mt-1">{dateString}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between w-full sm:w-auto gap-6 sm:pr-8">
                  <div className="text-5xl font-black tracking-tight text-slate-800 font-mono">
                    {timeString}
                  </div>
                  
                  {/* 基準タイムゾーン以外は削除可能 */}
                  {!isBase && (
                    <button
                      onClick={() => removeZone(tz)}
                      className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors sm:absolute sm:right-4 sm:top-1/2 sm:-translate-y-1/2"
                      aria-label="削除"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
}
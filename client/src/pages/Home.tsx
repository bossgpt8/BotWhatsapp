import { CyberLayout } from "@/components/CyberLayout";
import { Terminal } from "@/components/Terminal";
import { StatusCard } from "@/components/StatusCard";
import { useBotStatus, useBotLogs, useBotAction } from "@/hooks/use-bot";
import { Power, RotateCcw, LogOut, Play, Smartphone, Shield, Key, QrCode, Copy } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Home() {
  const { data: status, isLoading: statusLoading } = useBotStatus();
  const { data: logs, isLoading: logsLoading } = useBotLogs();
  const { mutate: executeAction, isPending } = useBotAction();
  const [phone, setPhone] = useState("");

  // Defensive fallback
  const botStatus = status?.status || "offline";
  const isOnline = botStatus === "online";

  return (
    <CyberLayout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/5 pb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-[10px] font-bold text-primary uppercase tracking-[0.3em]">System Dashboard</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-display font-black tracking-tighter text-white">
              BOSS COMMAND
            </h1>
            <p className="text-muted-foreground font-medium mt-2 max-w-lg">
              Next-generation WhatsApp automation interface. Monitor performance, manage links, and control bot operations from a single unified workspace.
            </p>
          </div>
          <div className="flex gap-4">
            <button
              onClick={() => executeAction({ action: "start" })}
              disabled={isPending || botStatus === "online" || botStatus === "starting"}
              className="cyber-button flex items-center justify-center gap-2 group px-8"
            >
              <Play className="w-5 h-5 group-hover:fill-current" />
              Initialize
            </button>
            <button
              onClick={() => executeAction({ action: "logout" })}
              disabled={isPending || !isOnline}
              className="cyber-button border-red-500/50 text-red-500 bg-red-500/10 hover:bg-red-500 hover:text-white flex items-center justify-center gap-2"
            >
              <LogOut className="w-5 h-5" />
              Terminate
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <StatusCard 
              status={botStatus} 
              qr={status?.qr || null} 
              pairingCode={status?.pairingCode || null}
              uptime={status?.uptime || 0} 
            />
            
            {!isOnline && botStatus !== "starting" && (
              <div className="cyber-card p-8 border-white/10 bg-black/60 backdrop-blur-xl">
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                    <Smartphone className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-2xl font-display font-bold text-white mb-1">Boss Bot Pair Code</h3>
                  <p className="text-muted-foreground text-sm">Link your WhatsApp device</p>
                </div>
                
                <Tabs defaultValue="pairing" className="w-full">
                  <TabsList className="grid w-full grid-cols-2 bg-gray-100 p-1 rounded-xl mb-6">
                    <TabsTrigger 
                      value="pairing" 
                      className="rounded-lg flex items-center justify-center gap-2 data-[state=active]:bg-black data-[state=active]:text-white text-black font-semibold py-3"
                    >
                      <Key className="w-4 h-4" />
                      Pair Code
                    </TabsTrigger>
                    <TabsTrigger 
                      value="qr" 
                      className="rounded-lg flex items-center justify-center gap-2 data-[state=active]:bg-black data-[state=active]:text-white text-black font-semibold py-3"
                    >
                      <QrCode className="w-4 h-4" />
                      QR Code
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="pairing" className="space-y-4">
                    <div>
                      <label className="text-sm text-muted-foreground mb-2 block">Enter your WhatsApp number with country code</label>
                      <Input 
                        placeholder="+2349015613510" 
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full bg-white/10 border-white/20 text-white placeholder:text-gray-500 h-12 rounded-xl text-lg"
                      />
                    </div>
                    
                    <button
                      onClick={() => executeAction({ action: "start", phoneNumber: phone })}
                      disabled={isPending || !phone || botStatus === "starting"}
                      className="w-full bg-black hover:bg-gray-900 text-white font-semibold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                      <Key className="w-5 h-5" />
                      {botStatus === "starting" ? "Generating..." : "Generate Pair Code"}
                    </button>
                    
                    <div className="bg-white/5 border border-white/10 rounded-xl p-6 text-center">
                      {status?.pairingCode ? (
                        <p className="text-3xl font-mono font-bold text-primary tracking-[0.4em]">{status.pairingCode}</p>
                      ) : (
                        <p className="text-muted-foreground">Your pair code will appear here</p>
                      )}
                    </div>
                    
                    <button
                      onClick={() => {
                        if (status?.pairingCode) {
                          navigator.clipboard.writeText(status.pairingCode);
                        }
                      }}
                      disabled={!status?.pairingCode}
                      className="w-full bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                      <Copy className="w-5 h-5" />
                      Copy Code
                    </button>
                    
                    {botStatus === "starting" && (
                      <p className="text-xs text-primary text-center animate-pulse">Connecting to WhatsApp... Please wait 15-20 seconds.</p>
                    )}
                  </TabsContent>
                  
                  <TabsContent value="qr" className="text-center">
                    {status?.qr ? (
                      <div className="bg-white p-6 rounded-xl inline-block">
                         <div className="w-48 h-48 bg-gray-100 flex items-center justify-center rounded">
                            <span className="text-[10px] text-black font-mono break-all p-2">{status.qr}</span>
                         </div>
                      </div>
                    ) : (
                      <div className="py-12 bg-white/5 border border-white/10 rounded-xl">
                        <QrCode className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground text-sm">Click Initialize to generate QR code</p>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="cyber-card p-6 bg-gradient-to-br from-primary/5 to-secondary/5 border-white/5">
                <h3 className="text-lg font-display font-bold mb-4 flex items-center gap-2 uppercase tracking-tight">
                  <Shield className="w-5 h-5 text-primary" /> 
                  Security Protocol
                </h3>
                <div className="space-y-4">
                  {[
                    { label: "Anti-Ban Matrix", value: "Active", color: "text-green-500" },
                    { label: "Identity Masking", value: "Encrypted", color: "text-green-500" },
                    { label: "Delay Throttle", value: "Randomized", color: "text-primary" }
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{item.label}</span>
                      <span className={`text-[10px] font-black ${item.color} uppercase`}>{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="cyber-card p-6 border-white/5 flex flex-col justify-center gap-4">
                <button
                  onClick={() => executeAction({ action: "restart" })}
                  disabled={isPending || botStatus === "offline"}
                  className="cyber-button flex items-center justify-center gap-3 w-full bg-white/5 border-white/10 hover:bg-white/10 text-white"
                >
                  <RotateCcw className="w-5 h-5 group-hover:rotate-180 transition-transform" />
                  System Reboot
                </button>
                <p className="text-[10px] text-center text-muted-foreground font-medium uppercase tracking-[0.2em]">
                  Emergency Override Controls
                </p>
              </div>
            </div>
          </div>
          <div className="lg:col-span-1">
            <div className="sticky top-24">
              <h3 className="text-[10px] font-bold text-primary uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                Live Command Stream
              </h3>
              <div className="rounded-2xl overflow-hidden border border-white/5">
                <Terminal logs={logs} isLoading={logsLoading} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </CyberLayout>
  );
}

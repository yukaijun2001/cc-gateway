import type { ReactNode, ComponentType } from 'react';
export type HostNumber = number | null | undefined;
export interface HostSeriesPoint {t:number;[key:string]:HostNumber}
export interface HostAlert {key:string;tone:string;text:string}
export interface HostPressure {some?:{avg10?:number|null};full?:{avg10?:number|null}}
export interface HostCpu {usagePercent:number;loadAvg1:number;loadAvg5:number;loadAvg15:number;coreCount:number;perCorePercent:number[];breakdown?:Record<string,number>}
export interface HostMemory {usagePercent:number;usedBytes:number;totalBytes:number;cachedBytes:number;buffersBytes:number;sReclaimableBytes:number;anonBytes:number;shmemBytes:number;freeBytes:number;availableBytes:number;dirtyBytes:number;writebackBytes:number;swap?:{usagePercent:number;usedBytes:number;totalBytes:number}|null}
export interface HostDisk {id?:string;name:string;utilPercent:number;readBytesPerSec:number;writeBytesPerSec:number;readIops:number;writeIops:number;readLatencyMs:number;writeLatencyMs:number;queueDepth:number}
export interface HostContainer {id:string;name:string;image:string;cpuPercent:number|null;memoryUsedBytes:number|null;memoryLimitBytes:number;memoryPercent:number|null;rxBytesPerSec:number|null;txBytesPerSec:number|null}
export interface HostSnapshot {available:boolean;scope_note?:string;cpu?:HostCpu|null;memory?:HostMemory|null;diskIo?:Omit<HostDisk,'name'>&{devices?:HostDisk[]}|null;network?:Record<string,number>|null;pressure?:{cpu?:HostPressure;io?:HostPressure;memory?:HostPressure}|null;tcp?:Record<string,number>|null;system?:{uptimeSeconds:number;procsRunning:number;procsBlocked:number;contextSwitchesPerSec:number}|null;vm?:{swapInPagesPerSec:number;swapOutPagesPerSec:number;majorFaultsPerSec:number;oomKillTotal:number;oomKillDelta:number}|null;sockets?:{tcpTimeWait:number;tcpInUse:number;tcpOrphan:number;tcpAlloc:number;fdAllocated:number;fdMax:number;socketsUsed:number}|null}
export interface HostMetricsReport {current?:{host:HostSnapshot;containers:{available:boolean;containers:HostContainer[]}}|null;series?:HostSeriesPoint[]}
export interface PingResult {id?:string;address:string;label:string;quality:string;lossPercent:number;rttAvgMs:number|null;rttMinMs:number|null;rttMaxMs:number|null;rttMdevMs:number|null;packetsReceived:number;packetsSent:number}
export interface TraceHop {hop:number;rttsMs:number[];timedOut:boolean;hosts:string[];annotations:string[]}
export interface TraceRoute {address:string;label:string;ok:boolean;reached:boolean;ranAtMs:number;error?:string|null;hops:TraceHop[]}
export interface NetworkQualityReport {available:boolean;pingIntervalMs:number;tracerouteIntervalMs:number;ping?:{results:PingResult[]}|null;pingSeries?:Array<{sampledAtMs:number;results:PingResult[]}>;traceroutes:TraceRoute[]}
export interface HostChartSeries {key:string;label:string;color:string|undefined}
export interface HostChartProps {data:HostSeriesPoint[];seriesDefs:HostChartSeries[];formatY(value:number):ReactNode;formatValue(value:number):ReactNode}
export interface HostTooltip {active?:boolean;payload?:ReadonlyArray<{dataKey?:unknown;value?:unknown}>;label?:unknown}
export interface HostMonitorDependencies {Chart:ComponentType<HostChartProps>}
export interface KibanaSessionResult {ok?:boolean;status?:string;message?:string}

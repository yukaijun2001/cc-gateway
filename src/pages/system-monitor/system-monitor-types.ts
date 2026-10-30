export interface CacheBucket {id?:string;bucket:string;requests:number;fullMisses:number;fullMissRate:number|null;readPct:number|null;write1hShare:number|null}
export interface CacheTop {id:string;name?:string|null;requests:number;staleMissRequests:number;staleMissWriteTokens:number;staleMissCost:number}
export interface CacheMonitorReport {hours:number;buckets:CacheBucket[];hourly:Array<{hour:string;staleMissRate:number|null;freshMissRate:number|null;write1hShare:number|null}>;waste:{staleMissRequests:number;staleMissWriteTokens:number;staleMissCost:number;totalWriteTokens:number;totalCost:number};topClients:CacheTop[];topAccounts:CacheTop[]}
export interface TcpStats {connections:number;appLimitedConnections:number;srttP50Ms?:number|null;srttP95Ms?:number|null;srttMaxMs?:number|null;minRttP50Ms?:number|null;retransRate?:number|null;deliveryRateP50Bps?:number|null;deliveryRateAllP50Bps?:number|null}
export interface TcpPeer extends TcpStats {id?:string;peer:string;egress?:string|null}
export interface TcpView {available:boolean;sampledAtMs:number;reason?:string;overall:TcpStats;peers:TcpPeer[]}
export interface TcpSeries {t:number;client?:TcpStats|null;upstream?:TcpStats|null}
export type TcpSeriesPicker = (row:TcpSeries)=>TcpStats|null|undefined;
export interface ProbeResult {id?:string;egressId:string;egressLabel:string;ok:boolean;httpStatus?:number;dnsMs?:number|null;connectMs?:number|null;tlsMs?:number|null;ttfbMs?:number|null;totalMs?:number|null;error?:string|null}
export interface NetworkMonitorReport {enabled:boolean;tcpIntervalMs:number;clientPorts:number[];tcp?:{client?:TcpView;upstream?:TcpView}|null;tcpSeries:TcpSeries[];probes:ProbeResult[];probeSeries:Array<{t:number;results:ProbeResult[]}>;probeIntervalMs:number;probeUrl:string}

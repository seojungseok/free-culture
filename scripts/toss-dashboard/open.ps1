# Owner-only desktop client. No API credentials or private key material in the checkout.
param([switch]$CheckOnly,[switch]$LocalTest)
$ErrorActionPreference='Stop'
$root=Join-Path $env:USERPROFILE 'AppData\Local\MwohajiTossStats'
$rsa=$null
$client=$null
try{
 $tokenFile=Join-Path $root 'owner.dpapi'
 $p=[Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($tokenFile),$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)
 $rsa=[Security.Cryptography.RSA]::Create()
 try{$n=0;$rsa.ImportPkcs8PrivateKey($p,[ref]$n)}finally{[Array]::Clear($p,0,$p.Length)}
 $at=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
 $nonce=[guid]::NewGuid().ToString('N')
 $message=[Text.Encoding]::UTF8.GetBytes("mwohaji.kr/toss-summary/v1|$at|$nonce")
 $signature=[Convert]::ToBase64String($rsa.SignData($message,[Security.Cryptography.HashAlgorithmName]::SHA256,[Security.Cryptography.RSASignaturePadding]::Pkcs1))
 $payload=@{at=$at;nonce=$nonce;signature=$signature}|ConvertTo-Json -Compress
 $handler=[Net.Http.HttpClientHandler]::new()
 $handler.AllowAutoRedirect=$false
 $handler.AutomaticDecompression=[Net.DecompressionMethods]::GZip -bor [Net.DecompressionMethods]::Deflate -bor [Net.DecompressionMethods]::Brotli
 $client=[Net.Http.HttpClient]::new($handler)
 $client.Timeout=[TimeSpan]::FromSeconds(90)
 $url=if($LocalTest){'http://127.0.0.1:3197/api/affiliate/toss-report'}else{'https://mwohaji.kr/api/affiliate/toss-report'}
 $body=[Net.Http.StringContent]::new($payload,[Text.Encoding]::UTF8,'application/json')
 $response=$client.PostAsync($url,$body).GetAwaiter().GetResult()
 if(!$response.IsSuccessStatusCode){throw "Status $([int]$response.StatusCode)"}
 $bytes=$response.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult()
 $data=[Text.Encoding]::UTF8.GetString($bytes)|ConvertFrom-Json -AsHashtable
 if($data.rows -isnot [array] -or $data.to -notmatch '^\d{4}-\d{2}-\d{2}$'){throw 'Format'}
 $template=[IO.File]::ReadAllText((Join-Path $PSScriptRoot 'dashboard.html'))
 $output=if($LocalTest){'preview.html'}else{'latest.html'}
 $file=Join-Path $root $output
 $html=$template.Replace('__TOSS_SUMMARY__',[Convert]::ToBase64String($bytes))
 [IO.File]::WriteAllText($file,$html,[Text.UTF8Encoding]::new($false))
 if($CheckOnly){
  $stats=$data.rows|Where-Object {$_.placement -notin @('home_theme_hero','home_theme_nav','home_seasonal_hero')}
  [pscustomobject]@{through=$data.to;days=$data.daysWithFiles.Count;groupCount=$data.rows.Count;impressions=($stats|Measure-Object impressions -Sum).Sum;clicks=($stats|Measure-Object clicks -Sum).Sum;truncated=$data.truncated}|ConvertTo-Json -Compress
 }else{Start-Process -FilePath $file}
}catch{
 $message='토스 통계를 새로 불러오지 못했습니다. 인터넷 연결과 PC 시간을 확인해 주세요. 새로 집계하지 못한 값은 0으로 표시하지 않습니다.'
 if($CheckOnly){if($null -ne $response){Write-Output "HTTP $([int]$response.StatusCode)"};Write-Output $_.Exception.GetType().Name;Write-Output $_.InvocationInfo.ScriptLineNumber;exit 1}
 Add-Type -AssemblyName PresentationFramework
 [System.Windows.MessageBox]::Show($message,'주말에 뭐하지? · 토스 통계')|Out-Null
 exit 1
}finally{if($null -ne $rsa){$rsa.Dispose()};if($null -ne $client){$client.Dispose()}}

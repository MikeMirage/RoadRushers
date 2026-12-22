import Foundation
import CoreImage
let base = URL(fileURLWithPath:#filePath).deletingLastPathComponent().path + "/"
let src = try Data(contentsOf:URL(fileURLWithPath:base+"all-choices.json"))
let links = try JSONSerialization.jsonObject(with:src) as! [[String:String]]
let ctx = CIContext(options:[.useSoftwareRenderer:true])
let decoder = CIDetector(ofType:CIDetectorTypeQRCode, context:ctx, options:[CIDetectorAccuracy:CIDetectorAccuracyHigh])!
var grids = [String:[String]]()
for item in links {
    let url = item["url"]!
    let filter = CIFilter(name:"CIQRCodeGenerator")!
    filter.setValue(Data(url.utf8),forKey:"inputMessage")
    filter.setValue("M",forKey:"inputCorrectionLevel")
    let code = filter.outputImage!
    let n=Int(code.extent.width)
    var data=[UInt8](repeating:0,count:n*n)
    ctx.render(code, toBitmap:&data,rowBytes:n,bounds:code.extent,format:.L8,colorSpace:CGColorSpaceCreateDeviceGray())
    var rows=[String]()
    for row in 0..<n {
        rows.append(data[(row*n)..<(row*n+n)].map{$0<128 ? "1":"0"}.joined())
    }
    if rows[1].suffix(8).hasPrefix("1111111")==false && rows[n-2].suffix(8).hasPrefix("1111111"){rows.reverse()}
    let raw = Data(rows.joined().map{ $0 == "1" ? UInt8(0):UInt8(255) })
    let img = CIImage(bitmapData:raw,bytesPerRow:n,size:CGSize(width:n,height:n),format:.L8,colorSpace:CGColorSpaceCreateDeviceGray())
    let qr = img.composited(over:CIImage(color:.white).cropped(to:img.extent.insetBy(dx:-5,dy:-5))).samplingNearest().transformed(by:CGAffineTransform(scaleX:9,y:9))
    let reads=decoder.features(in:qr).compactMap{($0 as? CIQRCodeFeature)?.messageString}
    if !reads.contains(url){print("Check",url)}
    if !reads.contains(url){exit(1)}
    grids[url] = rows
}
try JSONSerialization.data(withJSONObject:grids, options:[.prettyPrinted,.withoutEscapingSlashes,.sortedKeys]).write(to:URL(fileURLWithPath:base+"all-routes-qr.json"))


print("verified",grids.count)

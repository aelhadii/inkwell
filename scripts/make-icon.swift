import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

func rgb(_ hex: UInt32) -> CGColor {
  CGColor(srgbRed: CGFloat((hex >> 16) & 0xff) / 255, green: CGFloat((hex >> 8) & 0xff) / 255, blue: CGFloat(hex & 0xff) / 255, alpha: 1)
}
let S = 1024
let ctx = CGContext(data: nil, width: S, height: S, bitsPerComponent: 8, bytesPerRow: 0,
                    space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
// Ink ground (iOS masks the corners itself).
ctx.setFillColor(rgb(0x1F1B17)); ctx.fill(CGRect(x: 0, y: 0, width: S, height: S))

// A paper note, tilted a little, with a soft shadow.
ctx.saveGState()
ctx.translateBy(x: 512, y: 512); ctx.rotate(by: -0.10); ctx.translateBy(x: -512, y: -512)
let card = CGRect(x: 232, y: 196, width: 560, height: 652)
ctx.setShadow(offset: CGSize(width: 0, height: -18), blur: 48, color: CGColor(gray: 0, alpha: 0.45))
ctx.addPath(CGPath(roundedRect: card, cornerWidth: 72, cornerHeight: 72, transform: nil))
ctx.setFillColor(rgb(0xFAF7F2)); ctx.fillPath()
ctx.setShadow(offset: .zero, blur: 0, color: nil)
// Ruled lines (hairline token, drawn heavier for icon scale).
ctx.setStrokeColor(rgb(0xE0D6C8)); ctx.setLineWidth(14); ctx.setLineCap(.round)
for (i, w) in [360.0, 400.0, 400.0, 250.0].enumerated() {
  let y = 652.0 - Double(i) * 104
  ctx.move(to: CGPoint(x: 312, y: y)); ctx.addLine(to: CGPoint(x: 312 + w, y: y))
}
ctx.strokePath()
// The ember caret, waiting to write at the end of the last line.
ctx.addPath(CGPath(roundedRect: CGRect(x: 592, y: 284, width: 30, height: 112), cornerWidth: 15, cornerHeight: 15, transform: nil))
ctx.setFillColor(rgb(0xC2410C)); ctx.fillPath()
ctx.restoreGState()

let url = URL(fileURLWithPath: CommandLine.arguments[1])
let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dest, ctx.makeImage()!, nil)
CGImageDestinationFinalize(dest)

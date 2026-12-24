import ExpoModulesCore
import Photos
import UIKit

public class KlypPhotoThumbnailsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("KlypPhotoThumbnails")

    AsyncFunction("getThumbnail") { (assetId: String, width: Double, height: Double, promise: Promise) in
      self.getThumbnail(assetId: assetId, width: width, height: height, promise: promise)
    }
    .runOnQueue(.main)
  }

  private func getThumbnail(assetId: String, width: Double, height: Double, promise: Promise) {
    let cleanId = assetId.hasPrefix("ph://") ? String(assetId.dropFirst(5)) : assetId
    let assets = PHAsset.fetchAssets(withLocalIdentifiers: [cleanId], options: nil)

    guard let asset = assets.firstObject, width > 0, height > 0 else {
      promise.resolve(nil)
      return
    }

    let scale = UIScreen.main.scale
    let targetSize = CGSize(
      width: max(1, width * scale),
      height: max(1, height * scale)
    )
    let cacheURL = thumbnailURL(assetId: cleanId, size: targetSize)

    if FileManager.default.fileExists(atPath: cacheURL.path) {
      promise.resolve(cacheURL.absoluteString)
      return
    }

    let options = PHImageRequestOptions()
    options.deliveryMode = .fastFormat
    options.resizeMode = .fast
    options.isNetworkAccessAllowed = true
    options.isSynchronous = false

    var didFinish = false
    PHImageManager.default().requestImage(
      for: asset,
      targetSize: targetSize,
      contentMode: .aspectFit,
      options: options
    ) { image, info in
      guard !didFinish else { return }

      if let cancelled = info?[PHImageCancelledKey] as? Bool, cancelled {
        didFinish = true
        promise.resolve(nil)
        return
      }

      if let error = info?[PHImageErrorKey] as? Error {
        didFinish = true
        promise.reject("KLYP_THUMBNAIL_ERROR", error.localizedDescription, error)
        return
      }

      guard let image, let data = image.jpegData(compressionQuality: 0.72) else {
        return
      }

      do {
        try FileManager.default.createDirectory(
          at: cacheURL.deletingLastPathComponent(),
          withIntermediateDirectories: true
        )
        try data.write(to: cacheURL, options: .atomic)
        didFinish = true
        promise.resolve(cacheURL.absoluteString)
      } catch {
        didFinish = true
        promise.reject("KLYP_THUMBNAIL_CACHE_ERROR", error.localizedDescription, error)
      }
    }
  }

  private func thumbnailURL(assetId: String, size: CGSize) -> URL {
    let safeId = assetId
      .components(separatedBy: CharacterSet.alphanumerics.inverted)
      .joined(separator: "_")
    let filename = "\(safeId)_\(Int(size.width))x\(Int(size.height)).jpg"
    let directory = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
      .appendingPathComponent("KlypThumbnails", isDirectory: true)
    return directory.appendingPathComponent(filename)
  }
}

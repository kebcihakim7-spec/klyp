import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Film, Pause, Play, Volume2, VolumeX } from 'lucide-react-native';
import { formatDuration, MediaItem } from '../types';
import { resolveAssetUri } from '../lib/library';
import { getPhotoThumbnail, nativeThumbnailModuleAvailable } from '../lib/photoThumbnails';

function displayUri(src: string): string {
  if (src.includes('://')) return src;
  if (Platform.OS === 'ios') return `ph://${src}`;
  return src;
}

interface MediaViewProps {
  item: MediaItem;
  thumbnail?: boolean;
  interactiveVideo?: boolean;
  showOriginal?: boolean;
  style?: object;
  contentFit?: 'cover' | 'contain';
}

function VideoPlayerCard({
  item,
  interactive,
}: {
  item: MediaItem;
  interactive: boolean;
}) {
  const [uri, setUri] = useState(item.src);
  const [muted, setMuted] = useState(true);
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = true;
    instance.muted = true;
  });
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    let cancelled = false;
    resolveAssetUri(item.id).then((next) => {
      if (!cancelled) setUri(next);
    });
    return () => {
      cancelled = true;
    };
  }, [item.id]);

  useEffect(() => {
    player.muted = muted;
  }, [muted, player]);

  useEffect(() => {
    const sub = player.addListener('timeUpdate', ({ currentTime }) => {
      setElapsed(currentTime);
    });
    return () => sub.remove();
  }, [player]);

  const togglePlay = () => {
    if (player.playing) {
      player.pause();
      setPlaying(false);
    } else {
      player.play();
      setPlaying(true);
    }
  };

  return (
    <View style={styles.fill}>
      <VideoView
        player={player}
        style={styles.fill}
        contentFit="contain"
        nativeControls={false}
      />
      {interactive ? (
        <>
          {!playing ? (
            <Pressable onPress={togglePlay} style={styles.playCenter}>
              <Play size={28} color="#fff" fill="#fff" />
            </Pressable>
          ) : null}
          <View style={styles.videoBar}>
            <View style={styles.timePill}>
              <Film size={12} color="#fff" />
              <Text style={styles.timeText}>
                {formatDuration(elapsed)} / {formatDuration(item.durationSec || player.duration)}
              </Text>
            </View>
            <View style={styles.videoActions}>
              <Pressable onPress={() => setMuted((v) => !v)} style={styles.roundDark}>
                {muted ? <VolumeX size={16} color="#fff" /> : <Volume2 size={16} color="#fff" />}
              </Pressable>
              <Pressable onPress={togglePlay} style={styles.roundDark}>
                {playing ? <Pause size={16} color="#fff" fill="#fff" /> : <Play size={16} color="#fff" fill="#fff" />}
              </Pressable>
            </View>
          </View>
        </>
      ) : null}
    </View>
  );
}

function LibraryThumbnail({
  item,
  style,
  contentFit,
  showOriginal = false,
}: {
  item: MediaItem;
  style?: object;
  contentFit: 'cover' | 'contain';
  showOriginal?: boolean;
}) {
  const nativeAvailable = nativeThumbnailModuleAvailable();
  const [layout, setLayout] = useState({ width: 0, height: 0 });
  const [thumbnailUri, setThumbnailUri] = useState<string | null>(null);
  const [thumbnailFailed, setThumbnailFailed] = useState(false);
  const [originalUri, setOriginalUri] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setThumbnailUri(null);
    setThumbnailFailed(false);

    if (!nativeAvailable || layout.width <= 0 || layout.height <= 0) return undefined;

    getPhotoThumbnail(item.id, layout.width, layout.height)
      .then((uri) => {
        if (cancelled) return;
        if (uri) setThumbnailUri(uri);
        else setThumbnailFailed(true);
      })
      .catch(() => {
        if (!cancelled) setThumbnailFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [item.id, layout.width, layout.height, nativeAvailable]);

  useEffect(() => {
    let cancelled = false;
    if (!showOriginal) {
      setOriginalUri(null);
      return undefined;
    }

    resolveAssetUri(item.id)
      .then((uri) => {
        if (!cancelled) setOriginalUri(uri);
      })
      .catch(() => {
        if (!cancelled) setOriginalUri(null);
      });

    return () => {
      cancelled = true;
    };
  }, [item.id, showOriginal]);

  const fallbackToCurrentAsset = !nativeAvailable || thumbnailFailed;
  const uri = originalUri || thumbnailUri || (fallbackToCurrentAsset ? displayUri(item.src) : null);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width !== layout.width || height !== layout.height) {
      setLayout({ width, height });
    }
  };

  return (
    <View onLayout={handleLayout} style={[styles.fill, style]}>
      {uri ? (
        <Image
          source={{ uri }}
          style={styles.fill}
          contentFit={contentFit}
          cachePolicy="memory-disk"
          transition={120}
          recyclingKey={item.id}
        />
      ) : (
        <View style={styles.thumbnailPlaceholder} />
      )}
      {item.type === 'video' ? (
        <View style={styles.badge}>
          <Play size={10} color="#fff" fill="#fff" />
          <Text style={styles.badgeText}>{formatDuration(item.durationSec)}</Text>
        </View>
      ) : null}
    </View>
  );
}

export function MediaView({
  item,
  thumbnail = false,
  interactiveVideo = false,
  showOriginal = false,
  style,
  contentFit = 'cover',
}: MediaViewProps) {
  if (item.type === 'video' && interactiveVideo && !thumbnail) {
    return (
      <View style={[styles.fill, style]}>
        <VideoPlayerCard item={item} interactive />
      </View>
    );
  }

  return (
    <LibraryThumbnail item={item} style={style} contentFit={contentFit} showOriginal={showOriginal} />
  );
}

const styles = StyleSheet.create({
  fill: {
    width: '100%',
    height: '100%',
  },
  thumbnailPlaceholder: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(148,163,184,0.18)',
  },
  badge: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15,23,42,0.5)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  playCenter: {
    position: 'absolute',
    alignSelf: 'center',
    top: '42%',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(15,23,42,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15,23,42,0.5)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  timeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  videoActions: {
    flexDirection: 'row',
    gap: 6,
  },
  roundDark: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(15,23,42,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

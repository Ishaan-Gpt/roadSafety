"""Cycles settings, one place. Everything is traced on the processor; the denoiser reads the surfaces' own colour and slope, so 16 looks a pixel are enough."""
import bpy, os, time
import numpy as np
S = bpy.context.scene


def quality(w=1280, spp=16, threads=0, blur=True):
    S.render.engine = 'CYCLES'
    c = S.cycles
    c.device, c.samples, c.use_denoising, c.denoiser = 'CPU', spp, True, 'OPENIMAGEDENOISE'
    c.denoising_input_passes, c.denoising_prefilter = 'RGB_ALBEDO_NORMAL', 'FAST'
    try:
        c.denoising_quality = 'HIGH' if spp >= 24 else 'BALANCED'
    except Exception:
        pass
    c.use_adaptive_sampling = False
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces, c.volume_bounces = 4, 2, 2, 3, 12, 0
    c.use_light_tree = False
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect, c.sample_clamp_direct = 3.0, 30.0
    c.use_auto_tile, c.blur_glossy = False, 1.0
    r = S.render
    r.use_persistent_data = os.environ.get('PERSIST', '0') == '1'
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, round(w * 9 / 16), 100
    r.use_motion_blur, r.motion_blur_shutter = blur, .5
    r.threads_mode = 'FIXED' if threads else 'AUTO'
    if threads:
        r.threads = threads
    r.film_transparent = False
    S.view_settings.view_transform = 'Raw'
    S.display_settings.display_device = 'sRGB'
    r.image_settings.file_format = 'OPEN_EXR'
    r.image_settings.color_mode, r.image_settings.color_depth, r.image_settings.exr_codec = 'RGB', '16', 'DWAA'


def shoot(path):
    t = time.time()
    S.render.filepath = path
    bpy.ops.render.render(write_still=True)
    return time.time() - t


def read(path):
    im = bpy.data.images.load(path)
    im.colorspace_settings.name = 'Non-Color'
    w, h = im.size
    a = np.empty(w * h * im.channels, np.float32)
    im.pixels.foreach_get(a)
    c = im.channels
    bpy.data.images.remove(im)
    return a.reshape(h, w, c)[::-1, :, :3].copy()

export async function getCurrentUserProfile(req, res, next) {
  try {
    const { data: profile, error } = await req.supabase
      .from('profiles')
      .select('*')
      .eq('id', req.user.id)
      .maybeSingle();

    if (error) {
      const err = new Error(error.message);
      err.statusCode = 400;
      throw err;
    }

    return res.status(200).json({
      user: {
        id: req.user.id,
        email: req.user.email,
        emailConfirmedAt: req.user.email_confirmed_at || null,
      },
      profile: profile || null,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateCurrentUserProfile(req, res, next) {
  try {
    const { full_name, focus_area, bio, avatar_color } = req.body || {};

    const payload = {
      id: req.user.id,
      email: req.user.email || null,
    };

    if (typeof full_name === 'string') {
      const trimmed = full_name.trim();
      if (!trimmed) {
        return res.status(400).json({ error: 'full_name cannot be empty.' });
      }
      payload.full_name = trimmed;
    }
    if (typeof focus_area === 'string') payload.focus_area = focus_area.trim();
    if (typeof bio === 'string') payload.bio = bio.trim();
    if (typeof avatar_color === 'string') payload.avatar_color = avatar_color.trim();

    const { data: profile, error } = await req.supabase
      .from('profiles')
      .upsert(payload, { onConflict: 'id' })
      .select('*')
      .single();

    if (error) {
      const err = new Error(error.message);
      err.statusCode = 400;
      throw err;
    }

    return res.status(200).json({ profile });
  } catch (err) {
    return next(err);
  }
}

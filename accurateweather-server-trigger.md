# Accurate Weather server deploy trigger

Pushing a change to this file on main runs **Deploy private Accurate Weather server**, which publishes the live
`accurateweather` Cloudflare Worker (website plus the shared /api/forecast brain) from the private
`noseeasauras/blendedforecast` repo on this public repo's free runners.

Source ref: average-blend-fix

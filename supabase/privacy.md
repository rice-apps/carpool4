# Rice Carpool privacy operations

## Before publishing

- Check that the production Supabase project has the **Before User Created** hook enabled under **Authentication → Hooks** and points to `public.hook_restrict_rice_google_signup`. The migration defines the function. [Hook activation](https://supabase.com/docs/guides/auth/auth-hooks) is a separate project setting. The Google account picker only suggests the Rice domain.
- Confirm that Google is the intended sign-in provider and that the project requests only the OpenID, email and profile scopes. Check that the [Google branding settings](https://developers.google.com/identity/verification/authentication-verification) use the verified site and the same privacy URL as the homepage, `https://carpool.riceapps.org/privacy`.
- Confirm that RiceApps monitors `team.riceapps@gmail.com` and that an authorized maintainer can handle requests. Check provider and backup retention before giving anyone a deletion timeline.

## Verify the request

Confirm what the requester wants. For a copy, correction or deletion, verify control of the account by sending a confirmation to the address on the Supabase Auth record. If they have lost access, escalate to the RiceApps lead for independent verification before disclosing or changing any data. Never ask for a password or sign-in code.

Use the verified Auth user ID, even if the person never created a profile. For a copy, exclude other riders’ data and credentials. Name and phone changes are available in Profile and apply to past rides too.

## Delete an account

Only an authorized administrator should perform these steps for a confirmed request. Check the project and make sure the Auth account is dedicated to Rice Carpool.

1. Review all rides the requester owns (`rides.owner_id`) and has joined (`ride_occupants.user_id`), including past and canceled rides. Explain that removing an owned ride also removes it from other riders’ histories. Confirm the affected rides with the requester before proceeding.
2. Resolve upcoming trips first. Have the requester cancel owned rides and leave joined rides in the app. Confirm affected riders know about the change. If the requester cannot do this, arrange notification and cancellation with the team. Direct database operations send no ride emails.
3. In a single database transaction, lock the verified Auth and profile rows and recheck the affected rides and memberships. Roll back if the account, ride list or trip status differs from what was reviewed, or if an active upcoming ride remains.
4. Remove only the reviewed ride IDs owned by the verified user, checking both ID and owner. This removes their occupant rows. Then delete the one matching `auth.users` row. The foreign keys remove the profile and remaining memberships without removing rides organized by others. Deleting the Auth row first fails for organizers, even if their rides are canceled.
5. Before committing, verify that the expected rows were removed, no requester profile, owned ride or membership remains, and other riders’ accounts and independently owned rides are intact. Roll back on any error or discrepancy. Never disable constraints to force deletion.
6. Confirm the result to the requester. Check separately for any feedback, support mail or provider records covered by the request. Do not promise to recall delivered email or erase others’ copies. [Existing access tokens](https://supabase.com/docs/guides/auth/managing-user-data) can remain valid until expiry.

-- Fix the infinite recursion in tenant_users RLS policy
-- Drop the problematic policy and recreate it correctly

-- Drop the existing policy
DROP POLICY IF EXISTS "Tenant members manage" ON tenant_users;

-- Create a new policy that doesn't cause recursion
-- Users can see their own tenant_users records directly
CREATE POLICY "Users see own tenant membership"
ON tenant_users
FOR SELECT
USING (user_id = auth.uid());

-- Users can only insert/update their own records (for self-service)
-- Admins can manage all records in their tenant (handled by service role in API)
CREATE POLICY "Users manage own membership"
ON tenant_users
FOR INSERT
WITH CHECK (user_id = auth.uid());

-- For updates, allow if it's their own record
CREATE POLICY "Users update own membership"
ON tenant_users
FOR UPDATE
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());


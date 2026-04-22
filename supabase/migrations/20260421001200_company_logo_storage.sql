-- Logos de empresa no bucket project-files, path company-logos/{company_id}/
-- Qualquer membro da empresa pode ler/escrever

DROP POLICY IF EXISTS "team reads company logos" ON storage.objects;
CREATE POLICY "team reads company logos" ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'project-files'
    AND (storage.foldername(name))[1] = 'company-logos'
    AND (storage.foldername(name))[2]::uuid IN (SELECT public.current_user_company_ids())
  );

DROP POLICY IF EXISTS "team writes company logos" ON storage.objects;
CREATE POLICY "team writes company logos" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'project-files'
    AND (storage.foldername(name))[1] = 'company-logos'
    AND (storage.foldername(name))[2]::uuid IN (SELECT public.current_user_company_ids())
  );

DROP POLICY IF EXISTS "team updates company logos" ON storage.objects;
CREATE POLICY "team updates company logos" ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'project-files'
    AND (storage.foldername(name))[1] = 'company-logos'
    AND (storage.foldername(name))[2]::uuid IN (SELECT public.current_user_company_ids())
  );

DROP POLICY IF EXISTS "team deletes company logos" ON storage.objects;
CREATE POLICY "team deletes company logos" ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'project-files'
    AND (storage.foldername(name))[1] = 'company-logos'
    AND (storage.foldername(name))[2]::uuid IN (SELECT public.current_user_company_ids())
  );

-- Logos devem ser publicamente legíveis (aparecem no contrato, emails, etc.)
DROP POLICY IF EXISTS "public reads company logos" ON storage.objects;
CREATE POLICY "public reads company logos" ON storage.objects
  FOR SELECT
  TO anon
  USING (
    bucket_id = 'project-files'
    AND (storage.foldername(name))[1] = 'company-logos'
  );

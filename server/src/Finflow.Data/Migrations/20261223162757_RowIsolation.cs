using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Finflow.Data.Migrations
{
    /// <summary>
    /// Isolamento por linha: o proprio PostgreSQL esconde as linhas de outras pessoas,
    /// mesmo que uma consulta da API esqueca o filtro.
    /// </summary>
    public partial class RowIsolation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                CREATE FUNCTION public.current_app_user() RETURNS uuid
                LANGUAGE sql STABLE SET search_path = ''
                AS $$ SELECT nullif(current_setting('app.user_id', true), '')::uuid $$;

                CREATE FUNCTION public.current_lookup_key() RETURNS bytea
                LANGUAGE sql STABLE SET search_path = ''
                AS $$ SELECT decode(nullif(current_setting('app.lookup_key', true), ''), 'hex') $$;

                ALTER TABLE users ENABLE ROW LEVEL SECURITY;
                ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
                ALTER TABLE preferences ENABLE ROW LEVEL SECURITY;
                ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
                ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
                ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
                ALTER TABLE goals ENABLE ROW LEVEL SECURITY;

                -- Antes do login so aparece a linha cujo resumo exato ja e conhecido
                CREATE POLICY users_find ON users FOR SELECT
                    USING (id = (SELECT public.current_app_user()) OR email_hash = (SELECT public.current_lookup_key()));
                CREATE POLICY users_create ON users FOR INSERT
                    WITH CHECK (id = (SELECT public.current_app_user()));
                CREATE POLICY users_change ON users FOR UPDATE
                    USING (id = (SELECT public.current_app_user()));
                CREATE POLICY users_remove ON users FOR DELETE
                    USING (id = (SELECT public.current_app_user()));

                CREATE POLICY sessions_find ON sessions FOR SELECT
                    USING (user_id = (SELECT public.current_app_user()) OR token_hash = (SELECT public.current_lookup_key()));
                CREATE POLICY sessions_create ON sessions FOR INSERT
                    WITH CHECK (user_id = (SELECT public.current_app_user()));
                CREATE POLICY sessions_change ON sessions FOR UPDATE
                    USING (user_id = (SELECT public.current_app_user()));
                CREATE POLICY sessions_remove ON sessions FOR DELETE
                    USING (user_id = (SELECT public.current_app_user()));

                CREATE POLICY preferences_owner ON preferences
                    USING (user_id = (SELECT public.current_app_user()));
                CREATE POLICY categories_owner ON categories
                    USING (user_id = (SELECT public.current_app_user()));
                CREATE POLICY transactions_owner ON transactions
                    USING (user_id = (SELECT public.current_app_user()));
                CREATE POLICY budgets_owner ON budgets
                    USING (user_id = (SELECT public.current_app_user()));
                CREATE POLICY goals_owner ON goals
                    USING (user_id = (SELECT public.current_app_user()));

                -- As duas unicas operacoes que olham para mais de uma conta. Nenhuma devolve dados de alguem.
                CREATE FUNCTION public.count_accounts() RETURNS bigint
                LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
                AS $$ SELECT count(*) FROM public.users $$;

                CREATE FUNCTION public.remove_expired_sessions(idle_since timestamptz) RETURNS void
                LANGUAGE sql SECURITY DEFINER SET search_path = ''
                AS $$ DELETE FROM public.sessions
                      WHERE expires_at < now() OR (last_seen_at < idle_since AND idle_since <= now() - interval '7 days') $$;

                REVOKE ALL ON FUNCTION public.count_accounts() FROM PUBLIC;
                REVOKE ALL ON FUNCTION public.remove_expired_sessions(timestamptz) FROM PUBLIC;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder) =>
            throw new System.NotSupportedException("O isolamento por linha nao pode ser desfeito.");
    }
}

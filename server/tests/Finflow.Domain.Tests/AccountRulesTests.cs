using Finflow.Domain;
using Finflow.Domain.Accounts;

namespace Finflow.Domain.Tests;

public class AccountRulesTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 23, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public void Email_fica_em_um_formato_unico() =>
        Assert.Equal("ana.lima@exemplo.com", EmailAddress.Require("  Ana.Lima@Exemplo.COM "));

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("sem-arroba")]
    [InlineData("a@b")]
    [InlineData("a@exemplo..com")]
    [InlineData("a@-exemplo.com")]
    [InlineData("a b@exemplo.com")]
    [InlineData("a@exemplo.com\nBcc: x@y.com")]
    [InlineData("<script>@exemplo.com")]
    public void Email_invalido_e_recusado(string? email) =>
        Assert.Equal("email_invalid", Assert.Throws<DomainException>(() => EmailAddress.Require(email)).Code);

    [Theory]
    [InlineData("curta", "password_short")]
    [InlineData(null, "password_short")]
    [InlineData("aaaaaaaaaaaa", "password_weak")]
    [InlineData("1234567890", "password_weak")]
    [InlineData("finflow-2026!", "password_weak")]
    [InlineData("anabeatriz#77", "password_weak")]
    public void Senha_previsivel_e_recusada(string? password, string code) =>
        Assert.Equal(code, Assert.Throws<DomainException>(
            () => PasswordRules.Require(password, "anabeatriz@exemplo.com")).Code);

    [Fact]
    public void Senha_enorme_e_recusada_antes_de_gastar_o_servidor() =>
        Assert.Equal("password_long", Assert.Throws<DomainException>(
            () => PasswordRules.Require(new string('x', 129), "a@exemplo.com")).Code);

    [Fact]
    public void Sessao_acaba_parada_ou_pelo_tempo_total()
    {
        var session = Session.Start(Guid.NewGuid(), [1], Now);

        Assert.True(session.IsActive(Now + Session.IdleLimit - TimeSpan.FromSeconds(1)));
        Assert.False(session.IsActive(Now + Session.IdleLimit));

        for (var day = 100; day <= 300; day += 100)
        {
            Assert.True(session.Touch(Now.AddDays(day)));
        }

        Assert.True(session.IsActive(Now.AddDays(399.9)));
        Assert.False(session.IsActive(Now + Session.TotalLimit));
    }

    [Fact]
    public void Uso_seguido_nao_grava_a_cada_pedido()
    {
        var session = Session.Start(Guid.NewGuid(), [1], Now);

        Assert.False(session.Touch(Now.AddMinutes(59)));
        Assert.True(session.Touch(Now.AddMinutes(61)));
    }

    [Fact]
    public void Codigo_de_recuperacao_e_sorteado_e_facil_de_copiar()
    {
        var codes = Enumerable.Range(0, 200).Select(_ => RecoveryCode.Create()).ToList();

        Assert.All(codes, code => Assert.Matches("^([0-9A-HJKMNP-TV-Z]{4}-){3}[0-9A-HJKMNP-TV-Z]{4}$", code));
        Assert.Equal(codes.Count, codes.Distinct().Count());
    }

    [Theory]
    [InlineData("ABCD-EFGH-JKMN-0123")]
    [InlineData(" abcd efgh jkmn 0123 ")]
    [InlineData("abcdefghjkmnoi23")]
    public void Codigo_de_recuperacao_aceita_o_jeito_de_cada_um_digitar(string typed) =>
        Assert.Equal("ABCDEFGHJKMN0123", RecoveryCode.Read(typed));

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("ABCD-EFGH-JKMN-012")]
    [InlineData("ABCD-EFGH-JKMN-01234")]
    [InlineData("UUUU-EFGH-JKMN-0123")]
    [InlineData("ÁBCD-EFGH-JKMN-0123")]
    public void Texto_que_nao_e_codigo_de_recuperacao_e_recusado(string? typed) => Assert.Null(RecoveryCode.Read(typed));
}

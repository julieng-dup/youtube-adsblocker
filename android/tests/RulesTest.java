package net.julieng.adslab;
public class RulesTest{
 static int n=0;
 static void check(boolean value){n++;if(!value)throw new AssertionError("case "+n);}
 public static void main(String[] args){
  check(Rules.skip("Ignorer"));check(Rules.skip("Ignorer 2"));check(Rules.skip("Ignorer l’annonce"));
  check(Rules.skip("Skip ads"));check(!Rules.skip("Ignorer les commentaires"));check(!Rules.skip("Publicité 2 sur 2"));
  check(Rules.ad("Publicité 2 sur 2"));check(Rules.ad("Ad 0:15"));check(!Rules.ad("Vidéo de publicité"));
  check(Rules.canSeek(true,true,15000,0));check(!Rules.canSeek(false,true,15000,0));check(!Rules.canSeek(true,false,15000,0));
  check(!Rules.canSeek(true,true,500000,0));check(!Rules.canSeek(true,true,15000,14800));
  check(FacebookRules.sponsored("Sponsorisé"));check(FacebookRules.sponsored("Sponsored"));
  check(!FacebookRules.sponsored("Vidéo sponsorisée par mon ami"));
  check(FacebookRules.skip("Ignorer la publicité"));check(FacebookRules.skip("Skip this ad"));
  check(!FacebookRules.skip("Ignorer les commentaires"));check(!FacebookRules.skip("Skip video"));
  check(FacebookRules.adClose("Fermer l’annonce"));check(!FacebookRules.adClose("Fermer"));
  check(FacebookRules.genericClose("Fermer"));check(!FacebookRules.genericClose("Acheter"));
  check(FacebookRules.reelHint("FbShortsViewerActivity"));check(FacebookRules.bannerHint("ShortsBannerAdView"));
  check(FacebookRules.canSwipe(true,true,false,false));check(!FacebookRules.canSwipe(true,true,true,false));
  check(!FacebookRules.canSwipe(false,true,false,false));check(!FacebookRules.canSwipe(true,false,false,false));
  check(!FacebookRules.canSwipe(true,true,false,true));
  System.out.println(n+" checks passed");
 }
}

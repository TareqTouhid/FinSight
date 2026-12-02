(function(){
"use strict";
var D=PG,P=D.PONDS,S=D.SPECIES,$=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function r1(x){return Math.round(x*10)/10}
function pad2(n){return (n<10?"0":"")+n}
var Core=window.FinSightCore;Core.init(D);var minutes=Core.now();   // demo clock now comes from the shared simulator core (starts at dawn 05:10, when oxygen is lowest)
/* ---------- icons: Hugeicons free set (stroke rounded, MIT, @hugeicons/core-free-icons 4.4.0), 24 grid ---------- */
var IC={
 dash:'<path d="M13.6903 19.4567C13.5 18.9973 13.5 18.4149 13.5 17.25C13.5 16.0851 13.5 15.5027 13.6903 15.0433C13.944 14.4307 14.4307 13.944 15.0433 13.6903C15.5027 13.5 16.0851 13.5 17.25 13.5C18.4149 13.5 18.9973 13.5 19.4567 13.6903C20.0693 13.944 20.556 14.4307 20.8097 15.0433C21 15.5027 21 16.0851 21 17.25C21 18.4149 21 18.9973 20.8097 19.4567C20.556 20.0693 20.0693 20.556 19.4567 20.8097C18.9973 21 18.4149 21 17.25 21C16.0851 21 15.5027 21 15.0433 20.8097C14.4307 20.556 13.944 20.0693 13.6903 19.4567Z"/><path d="M13.6903 8.95671C13.5 8.49728 13.5 7.91485 13.5 6.75C13.5 5.58515 13.5 5.00272 13.6903 4.54329C13.944 3.93072 14.4307 3.44404 15.0433 3.1903C15.5027 3 16.0851 3 17.25 3C18.4149 3 18.9973 3 19.4567 3.1903C20.0693 3.44404 20.556 3.93072 20.8097 4.54329C21 5.00272 21 5.58515 21 6.75C21 7.91485 21 8.49728 20.8097 8.95671C20.556 9.56928 20.0693 10.056 19.4567 10.3097C18.9973 10.5 18.4149 10.5 17.25 10.5C16.0851 10.5 15.5027 10.5 15.0433 10.3097C14.4307 10.056 13.944 9.56928 13.6903 8.95671Z"/><path d="M3.1903 19.4567C3 18.9973 3 18.4149 3 17.25C3 16.0851 3 15.5027 3.1903 15.0433C3.44404 14.4307 3.93072 13.944 4.54329 13.6903C5.00272 13.5 5.58515 13.5 6.75 13.5C7.91485 13.5 8.49728 13.5 8.95671 13.6903C9.56928 13.944 10.056 14.4307 10.3097 15.0433C10.5 15.5027 10.5 16.0851 10.5 17.25C10.5 18.4149 10.5 18.9973 10.3097 19.4567C10.056 20.0693 9.56928 20.556 8.95671 20.8097C8.49728 21 7.91485 21 6.75 21C5.58515 21 5.00272 21 4.54329 20.8097C3.93072 20.556 3.44404 20.0693 3.1903 19.4567Z"/><path d="M3.1903 8.95671C3 8.49728 3 7.91485 3 6.75C3 5.58515 3 5.00272 3.1903 4.54329C3.44404 3.93072 3.93072 3.44404 4.54329 3.1903C5.00272 3 5.58515 3 6.75 3C7.91485 3 8.49728 3 8.95671 3.1903C9.56928 3.44404 10.056 3.93072 10.3097 4.54329C10.5 5.00272 10.5 5.58515 10.5 6.75C10.5 7.91485 10.5 8.49728 10.3097 8.95671C10.056 9.56928 9.56928 10.056 8.95671 10.3097C8.49728 10.5 7.91485 10.5 6.75 10.5C5.58515 10.5 5.00272 10.5 4.54329 10.3097C3.93072 10.056 3.44404 9.56928 3.1903 8.95671Z"/>',
 waves:'<path d="M2 12.1932C2.68524 13.2443 3.57104 13.2443 4.27299 12.1932C6.52985 8.7408 8.67954 14.6764 10.273 12.2321C12.703 8.56944 14.4508 14.9218 16.273 12.1932C18.6492 8.5582 20.1295 14.5776 22 12.5842"/><path d="M2 6.1932C2.68524 7.24434 3.57104 7.24434 4.27299 6.1932C6.52985 2.7408 8.67954 8.67642 10.273 6.23213C12.703 2.56944 14.4508 8.92184 16.273 6.1932C18.6492 2.5582 20.1295 8.57758 22 6.58418"/><path d="M2 18.1932C2.68524 19.2443 3.57104 19.2443 4.27299 18.1932C6.52985 14.7408 8.67954 20.6764 10.273 18.2321C12.703 14.5694 14.4508 20.9218 16.273 18.1932C18.6492 14.5582 20.1295 20.5776 22 18.5842"/>',
 bell:'<path d="M15.5 18C15.5 19.933 13.933 21.5 12 21.5C10.067 21.5 8.5 19.933 8.5 18"/><path d="M19.2311 18H4.76887C3.79195 18 3 17.208 3 16.2311C3 15.762 3.18636 15.3121 3.51809 14.9803L4.12132 14.3771C4.68393 13.8145 5 13.0514 5 12.2558V9.5C5 5.63401 8.13401 2.5 12 2.5C15.866 2.5 19 5.634 19 9.5V12.2558C19 13.0514 19.3161 13.8145 19.8787 14.3771L20.4819 14.9803C20.8136 15.3121 21 15.762 21 16.2311C21 17.208 20.208 18 19.2311 18Z"/>',
 msg:'<path d="M21.9598 12.9919C21.6856 17.2342 18.3536 20.6134 14.1706 20.8915C13.4574 20.9389 12.7285 21.001 12 21.001C10.4054 21.001 8.95127 20.8637 7.44544 20.2902C7.44544 20.2902 5.56108 21.7589 3.69962 21.4587C3.31009 21.3959 3.11532 21.3644 3.00091 21.1343C2.8865 20.9042 3.00788 20.6756 3.25063 20.2185C3.65964 19.4483 3.92248 18.6737 3.80076 17.8306C3.73703 17.3892 3.50433 16.9974 3.27644 16.6136L3.26529 16.5948C2.62637 15.5188 2.12462 14.2975 2.04024 12.9919C1.98659 12.1617 1.98659 11.3019 2.04024 10.4717C2.31441 6.22935 5.64639 2.85011 9.8294 2.57205C11.2536 2.47738 12.7435 2.47719 14.1706 2.57205C18.3536 2.85011 21.6856 6.22935 21.9598 10.4717C22.0134 11.3019 22.0134 12.1617 21.9598 12.9919Z"/><path d="M8.75 14.501H15.25M8.75 9.50098H12.25"/>',
 radio:'<path d="M8.25 14.5C10.25 12.5 13.75 12.5 15.75 14.5"/><path d="M18.5 11.5C14.7324 8.16667 9.5 8.16667 5.5 11.5"/><path d="M2 8.5C8.31579 3.16669 15.6842 3.16668 22 8.49989"/><circle cx="12" cy="18" r="1.5"/>',
 fish:'<path d="M13.6677 15C13.2984 14.0429 13.1016 13.0373 13.1016 12C13.1016 10.9627 13.2984 9.95713 13.6677 9"/><path d="M17.4766 11.25H17.3516M17.6016 11.25C17.6016 11.3881 17.4896 11.5 17.3516 11.5C17.2135 11.5 17.1016 11.3881 17.1016 11.25C17.1016 11.1119 17.2135 11 17.3516 11C17.4896 11 17.6016 11.1119 17.6016 11.25Z"/><path d="M14.04 5.1904C13.9896 5.12737 13.9644 5.09586 13.9397 5.06642C13.3876 4.41078 12.5818 4.02299 11.7256 4.00099C11.6872 4 11.6469 4 11.5663 4C11.4744 4 11.4285 4 11.3977 4.00191C10.6563 4.04786 10.2227 4.85914 10.5957 5.50223C10.6112 5.52897 10.6367 5.56723 10.6876 5.64375L11.1289 6.30648C9.58664 6.73983 7.93907 7.66049 6.21565 9.24228C5.82789 8.45525 4.90374 7.65443 3.93528 7.25496C3.49839 7.07475 3.27995 6.98464 2.85396 7.23183C2.42796 7.47901 2.39065 7.76576 2.31603 8.33925C2.1639 9.50839 2.22569 10.9644 3.04325 12.0007C2.25056 13.0056 2.16815 14.4042 2.30241 15.5537C2.36672 16.1043 2.39888 16.3796 2.86731 16.6244C3.33574 16.8692 3.55248 16.7529 3.98594 16.5202C4.96744 15.9933 6.01367 15.1677 6.21565 14.7577C7.93903 16.3395 9.58656 17.2602 11.1288 17.6937L10.6876 18.3563C10.6367 18.4328 10.6112 18.471 10.5957 18.4978C10.2227 19.1409 10.6563 19.9521 11.3977 19.9981C11.4285 20 11.4744 20 11.5663 20C11.6469 20 11.6872 20 11.7256 19.999C12.5818 19.977 13.3876 19.5892 13.9397 18.9336C13.9644 18.9041 13.9896 18.8726 14.04 18.8096L14.4588 18.2854C14.5751 18.1399 14.6332 18.0671 14.6945 18.012C14.7774 17.9375 14.8433 17.8942 14.9445 17.8477C15.0193 17.8132 15.1281 17.7835 15.3455 17.7241C17.6519 17.0943 19.5401 15.479 20.8483 13.8337C21.4494 13.0776 21.75 12.6996 21.75 12.0008C21.75 11.3019 21.4495 10.9239 20.8483 10.1678C19.5402 8.5224 17.6522 6.90684 15.3461 6.27664C15.1285 6.21719 15.0197 6.18746 14.9448 6.15295C14.8437 6.1064 14.778 6.06318 14.6952 5.98881C14.6338 5.93366 14.5757 5.86085 14.4593 5.71522L14.04 5.1904Z" fill-rule="evenodd" clip-rule="evenodd"/>',
 search:'<path d="M17 17L21 21"/><path d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z"/>',
 chev:'<path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9"/>',
 back:'<path d="M15 6C15 6 9.00001 10.4189 9 12C8.99999 13.5812 15 18 15 18"/>',
 more:'<path d="M11.9967 12.5V12M11.9967 6.5V6M11.9967 18.5V18M12.9967 12.5C12.9967 11.9477 12.549 11.5 11.9967 11.5C11.4444 11.5 10.9967 11.9477 10.9967 12.5C10.9967 13.0523 11.4444 13.5 11.9967 13.5C12.549 13.5 12.9967 13.0523 12.9967 12.5ZM12.9967 6.5C12.9967 5.94772 12.549 5.5 11.9967 5.5C11.4444 5.5 10.9967 5.94772 10.9967 6.5C10.9967 7.05228 11.4444 7.5 11.9967 7.5C12.549 7.5 12.9967 7.05228 12.9967 6.5ZM12.9967 18.5C12.9967 17.9477 12.549 17.5 11.9967 17.5C11.4444 17.5 10.9967 17.9477 10.9967 18.5C10.9967 19.0523 11.4444 19.5 11.9967 19.5C12.549 19.5 12.9967 19.0523 12.9967 18.5Z"/>',
 map:'<path d="M7.99609 3.34375C7.99609 9.09164 7.99609 12.3143 7.99609 18.0621M14.9961 20.0923V5.88141"/><path d="M1.99609 15.8671V8.39062C1.99609 7.16968 1.99609 6.55922 2.29479 6.06863C2.59349 5.57805 3.13141 5.30504 4.20724 4.75902L4.67742 4.52039C6.30984 3.69189 7.12605 3.27764 8.00812 3.25133C8.89019 3.22502 9.72895 3.5899 11.4065 4.31967L13.4204 5.19579C14.1972 5.5337 14.5856 5.70266 14.9961 5.70266C15.4066 5.70266 15.795 5.5337 16.5718 5.19579L17.8143 4.65524C19.7032 3.83355 20.6476 3.42271 21.3218 3.87401C21.9961 4.32531 21.9961 5.36828 21.9961 7.4542V15.3847C21.9961 16.6832 21.9961 17.3324 21.6658 17.8409C21.3355 18.3494 20.7476 18.6051 19.5718 19.1166L18.1474 19.7362C16.5939 20.4121 15.8171 20.75 14.9961 20.75C14.1751 20.75 13.3983 20.4121 11.8447 19.7362L9.39393 18.6701C8.70287 18.3695 8.35734 18.2191 7.99029 18.2036C7.62324 18.1881 7.2666 18.3088 6.55334 18.5501L5.94478 18.7561C4.14291 19.3657 3.24196 19.6706 2.61903 19.2148C1.99609 18.7591 1.99609 17.7951 1.99609 15.8671Z"/>',
 list:'<path d="M9.12109 5H21.1211"/><path d="M9.12109 12H21.1211"/><path d="M9.12109 19H21.1211"/><path d="M3.24609 5H3.12109M3.37109 5C3.37109 5.13807 3.25916 5.25 3.12109 5.25C2.98302 5.25 2.87109 5.13807 2.87109 5C2.87109 4.86193 2.98302 4.75 3.12109 4.75C3.25916 4.75 3.37109 4.86193 3.37109 5Z"/><path d="M3.24609 12H3.12109M3.37109 12C3.37109 12.1381 3.25916 12.25 3.12109 12.25C2.98302 12.25 2.87109 12.1381 2.87109 12C2.87109 11.8619 2.98302 11.75 3.12109 11.75C3.25916 11.75 3.37109 11.8619 3.37109 12Z"/><path d="M3.24609 19H3.12109M3.37109 19C3.37109 19.1381 3.25916 19.25 3.12109 19.25C2.98302 19.25 2.87109 19.1381 2.87109 19C2.87109 18.8619 2.98302 18.75 3.12109 18.75C3.25916 18.75 3.37109 18.8619 3.37109 19Z"/>',
 x:'<path d="M18.9991 19L5 5.00098"/><path d="M19 5L5.00092 18.999"/>',
 sun:'<path d="M16.9991 12C16.9991 14.7614 14.7605 17 11.9991 17C9.23766 17 6.99908 14.7614 6.99908 12C6.99908 9.23858 9.23766 7 11.9991 7C14.7605 7 16.9991 9.23858 16.9991 12Z"/><path d="M12.1247 3.25H11.9997M12.1242 20.75H11.9992M20.75 12.125V12M3.25 12.125V12M18.2752 5.90098L18.1868 5.81259M5.90051 18.275L5.81212 18.1866M18.0987 18.2756L18.187 18.1872M5.72429 5.9012L5.81267 5.81282M12.2497 3.25C12.2497 3.38807 12.1378 3.5 11.9997 3.5C11.8616 3.5 11.7497 3.38807 11.7497 3.25C11.7497 3.11193 11.8616 3 11.9997 3C12.1378 3 12.2497 3.11193 12.2497 3.25ZM12.2492 20.75C12.2492 20.8881 12.1373 21 11.9992 21C11.8611 21 11.7492 20.8881 11.7492 20.75C11.7492 20.6119 11.8611 20.5 11.9992 20.5C12.1373 20.5 12.2492 20.6119 12.2492 20.75ZM20.75 12.25C20.6119 12.25 20.5 12.1381 20.5 12C20.5 11.8619 20.6119 11.75 20.75 11.75C20.8881 11.75 21 11.8619 21 12C21 12.1381 20.8881 12.25 20.75 12.25ZM3.25 12.25C3.11193 12.25 3 12.1381 3 12C3 11.8619 3.11193 11.75 3.25 11.75C3.38807 11.75 3.5 11.8619 3.5 12C3.5 12.1381 3.38807 12.25 3.25 12.25ZM18.3636 5.98937C18.266 6.087 18.1077 6.087 18.01 5.98937C17.9124 5.89174 17.9124 5.73345 18.01 5.63582C18.1077 5.53819 18.266 5.53819 18.3636 5.63582C18.4612 5.73345 18.4612 5.89174 18.3636 5.98937ZM5.9889 18.3634C5.89127 18.461 5.73297 18.461 5.63534 18.3634C5.53771 18.2658 5.53771 18.1075 5.63534 18.0099C5.73297 17.9122 5.89127 17.9122 5.9889 18.0099C6.08653 18.1075 6.08653 18.2658 5.9889 18.3634ZM18.0103 18.364C17.9126 18.2663 17.9126 18.108 18.0103 18.0104C18.1079 17.9128 18.2662 17.9128 18.3638 18.0104C18.4614 18.108 18.4614 18.2663 18.3638 18.364C18.2662 18.4616 18.1079 18.4616 18.0103 18.364ZM5.6359 5.98959C5.53827 5.89196 5.53827 5.73367 5.6359 5.63604C5.73353 5.53841 5.89182 5.53841 5.98945 5.63604C6.08708 5.73367 6.08708 5.89196 5.98945 5.98959C5.89182 6.08722 5.73353 6.08722 5.6359 5.98959Z"/>',
 moon:'<path d="M21.5 14.0784C20.3003 14.7189 18.9301 15.0821 17.4751 15.0821C12.7491 15.0821 8.91792 11.2509 8.91792 6.52485C8.91792 5.06986 9.28105 3.69968 9.92163 2.5C5.66765 3.49698 2.5 7.31513 2.5 11.8731C2.5 17.1899 6.8101 21.5 12.1269 21.5C16.6849 21.5 20.503 18.3324 21.5 14.0784Z"/>',
 expand:'<path d="M12.5 18C12.5 18 18.5 13.5811 18.5 12C18.5 10.4188 12.5 6 12.5 6"/><path d="M5.50005 18C5.50005 18 11.5 13.5811 11.5 12C11.5 10.4188 5.5 6 5.5 6"/>',
 alert:'<path d="M13.9248 21H10.0752C5.44476 21 3.12955 21 2.27636 19.4939C1.42317 17.9879 2.60736 15.9914 4.97574 11.9985L6.90057 8.75333C9.17559 4.91778 10.3131 3 12 3C13.6869 3 14.8244 4.91777 17.0994 8.75332L19.0243 11.9985C21.3926 15.9914 22.5768 17.9879 21.7236 19.4939C20.8704 21 18.5552 21 13.9248 21Z"/><path d="M12 9V13"/><path d="M12.125 16.75H12M12.25 16.75C12.25 16.8881 12.1381 17 12 17C11.8619 17 11.75 16.8881 11.75 16.75C11.75 16.6119 11.8619 16.5 12 16.5C12.1381 16.5 12.25 16.6119 12.25 16.75Z"/>',
 check:'<path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z"/><path d="M8 12.5L10.5 15L16 9"/>',
 xc:'<path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z"/><path d="M14.9994 15L12 12.0003M12 12.0003L9 9M12 12.0003L9.00064 15M12 12.0003L15 9"/>',
 eye:'<path d="M21.544 11.045C21.848 11.4713 22 11.6845 22 12C22 12.3155 21.848 12.5287 21.544 12.955C20.1779 14.8706 16.6892 19 12 19C7.31078 19 3.8221 14.8706 2.45604 12.955C2.15201 12.5287 2 12.3155 2 12C2 11.6845 2.15201 11.4713 2.45604 11.045C3.8221 9.12944 7.31078 5 12 5C16.6892 5 20.1779 9.12944 21.544 11.045Z"/><path d="M15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15C13.6569 15 15 13.6569 15 12Z"/>',
 cloudoff:'<path d="M17.4776 10.5001C17.485 10.5 17.4925 10.5 17.5 10.5C19.9853 10.5 22 12.5147 22 15C22 15.8582 21.7597 16.6604 21.3428 17.3428M17.4776 10.5001C17.4924 10.3354 17.5 10.1686 17.5 10C17.5 6.96243 15.0376 4.5 12 4.5C10.9945 4.5 10.052 4.76982 9.24101 5.24101M17.4776 10.5001C17.4039 11.3178 17.1512 12.0839 16.759 12.759M6.52042 9.5227C3.98398 9.76407 2 11.9003 2 14.5C2 17.2614 4.23858 19.5 7 19.5H17.5C18.0928 19.5 18.6588 19.3854 19.1771 19.1771M6.52042 9.5227C6.67826 9.50768 6.83823 9.5 7 9.5C8.12582 9.5 9.16474 9.87209 10.0005 10.5M6.52042 9.5227C6.59145 8.69641 6.84518 7.92232 7.24101 7.24101"/><path d="M2 2L22 22"/>',
 wrench:'<path d="M3.74416 16.1113L8.66248 12.5982C9.18807 12.2228 9.5 11.6167 9.5 10.9708V7.5C9.5 4.73858 11.7386 2.5 14.5 2.5H18L14.9811 6.81268C14.7029 7.2102 14.7501 7.75013 15.0932 8.09325L15.9068 8.90675C16.2499 9.24987 16.7898 9.29714 17.1873 9.01888L21.5 6V9.5C21.5 12.2614 19.2614 14.5 16.5 14.5H13.0292C12.3833 14.5 11.7772 14.8119 11.4018 15.3375L7.88869 20.2558C7.33099 21.0366 6.43055 21.5 5.47105 21.5C3.83018 21.5 2.5 20.1698 2.5 18.529C2.5 17.5695 2.96338 16.669 3.74416 16.1113Z"/>',
 info:'<circle cx="12" cy="12" r="10"/><path d="M12 16V12"/><path d="M12.125 8.25H12M12.25 8.25C12.25 8.11193 12.1381 8 12 8C11.8619 8 11.75 8.11193 11.75 8.25C11.75 8.38807 11.8619 8.5 12 8.5C12.1381 8.5 12.25 8.38807 12.25 8.25Z"/>',
 activity:'<path d="M12 21C7.75736 21 5.63604 21 4.31802 19.682C3 18.364 3 16.2426 3 12C3 7.75736 3 5.63604 4.31802 4.31802C5.63604 3 7.75736 3 12 3C16.2426 3 18.364 3 19.682 4.31802C21 5.63604 21 7.75736 21 12C21 16.2426 21 18.364 19.682 19.682C18.364 21 16.2426 21 12 21Z"/><path d="M7 14L9 12C9.40894 11.5911 9.61341 11.3866 9.83398 11.2773C10.2536 11.0693 10.7464 11.0693 11.166 11.2773C11.3866 11.3866 11.5911 11.5911 12 12L12 12C12.4089 12.4089 12.6134 12.6134 12.834 12.7227C13.2536 12.9307 13.7464 12.9307 14.166 12.7227C14.3866 12.6134 14.5911 12.4089 15 12L17 10"/>',
 up:'<path d="M17.9998 15C17.9998 15 13.5809 9.00001 11.9998 9C10.4187 8.99999 5.99985 15 5.99985 15"/>',
 down:'<path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9"/>',
 flat:'<path d="M20.9922 12L2.99219 12"/>',
 image:'<circle cx="7.5" cy="7.5" r="1.5"/><path d="M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z"/><path d="M5 21C9.37246 15.775 14.2741 8.88406 21.4975 13.5424"/>',
 clock:'<circle cx="12" cy="12" r="10"/><path d="M12 8V12L14 14"/>',
 wave2:'<path d="M2 12.1932C2.68524 13.2443 3.57104 13.2443 4.27299 12.1932C6.52985 8.7408 8.67954 14.6764 10.273 12.2321C12.703 8.56944 14.4508 14.9218 16.273 12.1932C18.6492 8.5582 20.1295 14.5776 22 12.5842"/><path d="M2 6.1932C2.68524 7.24434 3.57104 7.24434 4.27299 6.1932C6.52985 2.7408 8.67954 8.67642 10.273 6.23213C12.703 2.56944 14.4508 8.92184 16.273 6.1932C18.6492 2.5582 20.1295 8.57758 22 6.58418"/><path d="M2 18.1932C2.68524 19.2443 3.57104 19.2443 4.27299 18.1932C6.52985 14.7408 8.67954 20.6764 10.273 18.2321C12.703 14.5694 14.4508 20.9218 16.273 18.1932C18.6492 14.5582 20.1295 20.5776 22 18.5842"/>',
 bars:'<path d="M7 6H11M7 11H15M7 16H19"/><path d="M3 3V13C3 16.7712 3 18.6569 4.17157 19.8284C5.34315 21 7.22876 21 11 21H21"/>',
 router:'<path d="M18 20.5H6C4.11438 20.5 3.17157 20.5 2.58579 19.9142C2 19.3284 2 18.3856 2 16.5C2 14.6144 2 13.6716 2.58579 13.0858C3.17157 12.5 4.11438 12.5 6 12.5H18C19.8856 12.5 20.8284 12.5 21.4142 13.0858C22 13.6716 22 14.6144 22 16.5C22 18.3856 22 19.3284 21.4142 19.9142C20.8284 20.5 19.8856 20.5 18 20.5Z"/><path d="M12 12.5V10.5"/><path d="M6 16.5H10"/><path d="M9.5 7.3647C10.2106 6.7981 11.0929 6.49038 12.0018 6.4922C12.9106 6.49401 13.7917 6.80527 14.5 7.3747M7 4.255C8.4189 3.11897 10.1824 2.5 12 2.5C13.8176 2.5 15.5811 3.11897 17 4.255"/><path d="M18.125 16.5H18M18.25 16.5C18.25 16.6381 18.1381 16.75 18 16.75C17.8619 16.75 17.75 16.6381 17.75 16.5C17.75 16.3619 17.8619 16.25 18 16.25C18.1381 16.25 18.25 16.3619 18.25 16.5Z"/><path d="M14.125 16.5H14M14.25 16.5C14.25 16.6381 14.1381 16.75 14 16.75C13.8619 16.75 13.75 16.6381 13.75 16.5C13.75 16.3619 13.8619 16.25 14 16.25C14.1381 16.25 14.25 16.3619 14.25 16.5Z"/>',
 leaf:'<path d="M7.64584 15.7108C7.23279 14.8966 7 13.9755 7 13C7 9.78484 9.5 7.5 13 7C17.0817 6.4169 18.8333 4.16667 20 3C23.5 16 17 19 13 19C11.9071 19 10.8825 18.7078 10 18.1973"/><path d="M3 21C3.5 18 5.45791 16.1355 10 15C13.2167 14.1958 15.4634 12.1791 17 10.0549"/>',
 drop:'<path d="M3.5 13.678C3.5 9.49387 7.08079 5.35907 9.59413 2.97222C10.9591 1.67593 13.0409 1.67593 14.4059 2.97222C16.9192 5.35907 20.5 9.49387 20.5 13.678C20.5 17.7804 17.2812 22 12 22C6.71878 22 3.5 17.7804 3.5 13.678Z"/><path d="M16 14C16 16.2091 14.2091 18 12 18"/>',
 thermo:'<path d="M16.5001 22C18.7092 22 20.5001 20.2091 20.5001 18C20.5001 16.9335 20.0827 15.9646 19.4024 15.2475C18.8957 14.7134 18.6424 14.4463 18.5712 14.2679C18.5001 14.0895 18.5001 13.8535 18.5001 13.3815V4C18.5001 2.89543 17.6046 2 16.5001 2C15.3955 2 14.5001 2.89543 14.5001 4V13.3815C14.5001 13.8535 14.5001 14.0895 14.4289 14.2679C14.3577 14.4463 14.1044 14.7134 13.5977 15.2475C12.9174 15.9646 12.5001 16.9335 12.5001 18C12.5001 20.2091 14.2909 22 16.5001 22Z"/><path d="M10.3133 15.8303C8.67792 15.5416 7.36329 14.104 7.20333 12.2607C7.01373 10.076 8.51806 8.14861 10.5634 7.95588C10.883 7.92576 11.197 7.9398 11.5 7.99327M10.2201 4L10.323 5.18677M6.04201 7.57572L5.18359 6.81058M4.611 12.505L3.5 12.6097M6.86776 17.0868L6.15499 18"/>',
 bubbles:'<circle cx="19" cy="13" r="2"/><circle cx="13" cy="19" r="3"/><circle cx="8.5" cy="7.5" r="5.5"/><path d="M6 7.5C6 6.11929 7.11929 5 8.5 5"/>',
 tup:'<path d="M3 17L7 13C7.88256 12.1174 8.32385 11.6762 8.86543 11.6274C8.95496 11.6193 9.04504 11.6193 9.13457 11.6274C9.67615 11.6762 10.1174 12.1174 11 13C11.8826 13.8826 12.3238 14.3238 12.8654 14.3726C12.955 14.3807 13.045 14.3807 13.1346 14.3726C13.6762 14.3238 14.1174 13.8826 15 13L20 8"/><path d="M16 7.27657C16 7.27657 20.101 6.65426 20.7234 7.27661C21.3458 7.89896 20.7234 12 20.7234 12"/>',
 tdown:'<path d="M3 7L7 11C7.88256 11.8826 8.32385 12.3238 8.86543 12.3726C8.95496 12.3807 9.04504 12.3807 9.13457 12.3726C9.67615 12.3238 10.1174 11.8826 11 11C11.8826 10.1174 12.3238 9.67615 12.8654 9.62737C12.955 9.6193 13.045 9.6193 13.1346 9.62737C13.6762 9.67615 14.1174 10.1174 15 11L20 16"/><path d="M20.7234 12C20.7234 12 21.3457 16.101 20.7234 16.7234C20.101 17.3458 16 16.7234 16 16.7234"/>',
 tflat:'<path d="M18.5 12L4.99997 12"/><path d="M13 18C13 18 19 13.5811 19 12C19 10.4188 13 6 13 6"/>',
 upr:'<path d="M9 6.65032C9 6.65032 15.9383 6.10759 16.9154 7.08463C17.8924 8.06167 17.3496 15 17.3496 15M16.5 7.5L6.5 17.5"/>',
 downr:'<path d="M9 17.3497C9 17.3497 15.9383 17.8924 16.9154 16.9154C17.8924 15.9383 17.3496 9 17.3496 9M16.5 16.5L6.5 6.5"/>',
 pulse:'<path d="M2 12H6L7.5 8L9.5 15L13 6L15.5 18L18 12H22"/>',
 shield:'<path d="M18.7088 3.49534C16.8165 2.55382 14.5009 2 12 2C9.4991 2 7.1835 2.55382 5.29116 3.49534C4.36318 3.95706 3.89919 4.18792 3.4496 4.91378C3 5.63965 3 6.34248 3 7.74814V11.2371C3 16.9205 7.54236 20.0804 10.173 21.4338C10.9067 21.8113 11.2735 22 12 22C12.7265 22 13.0933 21.8113 13.8269 21.4338C16.4576 20.0804 21 16.9205 21 11.2371L21 7.74814C21 6.34249 21 5.63966 20.5504 4.91378C20.1008 4.18791 19.6368 3.95706 18.7088 3.49534Z"/>',
 pin:'<path d="M13.6177 21.367C13.1841 21.773 12.6044 22 12.0011 22C11.3978 22 10.8182 21.773 10.3845 21.367C6.41302 17.626 1.09076 13.4469 3.68627 7.37966C5.08963 4.09916 8.45834 2 12.0011 2C15.5439 2 18.9126 4.09916 20.316 7.37966C22.9082 13.4393 17.599 17.6389 13.6177 21.367Z"/><path d="M15.5 11C15.5 12.933 13.933 14.5 12 14.5C10.067 14.5 8.5 12.933 8.5 11C8.5 9.067 10.067 7.5 12 7.5C13.933 7.5 15.5 9.067 15.5 11Z"/>',
 fan:'<path d="M9.26281 12.2458C7.19268 12.0545 4.64013 12.1232 3.2361 12.9338L3.08751 13.0196C2.62814 13.2848 2.28791 13.723 2.25891 14.2527C2.21535 15.0482 2.30808 16.3264 3.07103 17.6479C4.42486 19.9928 6.77519 21.0713 7.76997 21.4394C8.06576 21.5489 8.38955 21.5054 8.66269 21.3477C9.16614 21.0571 9.37976 20.4464 9.24709 19.8804C8.87657 18.2997 8.79308 16.0301 9.9787 14.2647C9.52837 13.8126 9.25 13.189 9.25 12.5005C9.25 12.4145 9.25434 12.3296 9.26281 12.2458Z"/><path d="M14.1611 13.1637C13.9722 13.8519 13.4966 14.4215 12.8706 14.7359C13.7391 16.6397 15.09 18.8587 16.5108 19.679L16.6594 19.7648C17.1188 20.03 17.6685 20.1055 18.1416 19.8658C18.8523 19.5058 19.913 18.7864 20.6759 17.4649C22.0297 15.12 21.7886 12.5453 21.61 11.4998C21.5569 11.1889 21.3574 10.9302 21.0842 10.7725C20.5808 10.4818 19.9451 10.6021 19.5213 11C18.3133 12.1341 16.3345 13.368 14.1611 13.1637Z"/><path d="M11.1722 10.0676C11.3577 10.0237 11.5511 10.0005 11.75 10.0005C12.3502 10.0005 12.901 10.212 13.3319 10.5645C14.5328 8.86728 15.75 6.62197 15.75 5.00049V4.82892C15.75 4.29848 15.5406 3.78471 15.0964 3.49477C14.4293 3.0593 13.2759 2.50049 11.75 2.50049C9.04235 2.50049 6.93318 3.99669 6.11697 4.67412C5.87428 4.87556 5.75 5.17768 5.75 5.49308C5.75 6.07441 6.17204 6.56474 6.72854 6.73284C8.25356 7.19351 10.2147 8.2251 11.1722 10.0676Z"/><path d="M14.2499 12.5002C14.2499 13.881 13.1307 15.0002 11.7499 15.0002C10.3692 15.0002 9.24994 13.881 9.24994 12.5002C9.24994 11.1195 10.3692 10.0002 11.7499 10.0002C13.1307 10.0002 14.2499 11.1195 14.2499 12.5002Z"/>',
 cal:'<path d="M16 2V6M8 2V6"/><path d="M13 4H11C7.22876 4 5.34315 4 4.17157 5.17157C3 6.34315 3 8.22876 3 12V14C3 17.7712 3 19.6569 4.17157 20.8284C5.34315 22 7.22876 22 11 22H13C16.7712 22 18.6569 22 19.8284 20.8284C21 19.6569 21 17.7712 21 14V12C21 8.22876 21 6.34315 19.8284 5.17157C18.6569 4 16.7712 4 13 4Z"/><path d="M3 10H21"/><path d="M10 18.5002L9.99999 13.8474C9.99999 13.6557 9.86325 13.5002 9.69458 13.5002H9M14 18.4983L15.4855 13.8923C15.4951 13.8626 15.5 13.8315 15.5 13.8002C15.5 13.6346 15.3657 13.5002 15.2 13.5002L13 13.5"/>',
 battlow:'<path d="M2 12C2 9.17157 2 7.75736 2.87868 6.87868C3.75736 6 5.17157 6 8 6H13C15.8284 6 17.2426 6 18.1213 6.87868C19 7.75736 19 9.17157 19 12C19 14.8284 19 16.2426 18.1213 17.1213C17.2426 18 15.8284 18 13 18H8C5.17157 18 3.75736 18 2.87868 17.1213C2 16.2426 2 14.8284 2 12Z"/><path d="M19 9.5L20.0272 9.6712C20.7085 9.78475 21.0491 9.84152 21.3076 10.0067C21.5618 10.1691 21.7612 10.4044 21.8796 10.6819C22 10.964 22 11.3093 22 12C22 12.6907 22 13.036 21.8796 13.3181C21.7612 13.5956 21.5618 13.8309 21.3076 13.9933C21.0491 14.1585 20.7085 14.2153 20.0272 14.3288L19 14.5"/><path d="M6 10V14"/>',
 lock:'<path d="M3 22H21"/><path d="M4 22V6C4 2.69067 4.78933 2 8.57143 2H15.4286C19.2107 2 20 2.69067 20 6V22"/><path d="M13.92 11.7592V9.85424C13.92 8.8324 13.0604 8.00403 12 8.00403C10.9396 8.00403 10.08 8.8324 10.08 9.85424V11.7592M15 14.0843C15 15.6952 13.6462 17.004 12 17.004C10.3538 17.004 9 15.6952 9 14.0843C9 12.374 10.3538 11.0739 12 11.0739C13.6462 11.0739 15 12.374 15 14.0843Z"/>'
};
function ic(n,c){return '<svg class="i'+(c?" "+c:"")+'" viewBox="0 0 24 24" aria-hidden="true">'+IC[n]+'</svg>'}
/* ---------- status model ---------- */
var ST={normal:{l:"Within range",i:"check",c:"var(--ok)"},watch:{l:"Watch",i:"eye",c:"var(--watch)"},warning:{l:"Warning",i:"alert",c:"var(--warn)"},critical:{l:"Critical",i:"xc",c:"var(--crit)"},device:{l:"Device issue",i:"wrench",c:"var(--dev)"},offline:{l:"Offline",i:"cloudoff",c:"var(--off)"}};
var ORDER=["critical","warning","watch","device","offline","normal"];
var BN={normal:'স্বাভাবিক',watch:'মনোযোগ দিন',warning:'পুনরায় পরীক্ষা করুন',critical:'তাৎক্ষণিক সতর্কতা',device:'যন্ত্রের সমস্যা',offline:'ডেটা নেই'};
function chip(s){return '<span class="chip s-'+s+(s==="offline"?" dash":"")+'" title="'+BN[s]+'">'+ic(ST[s].i,"s14")+ST[s].l+'</span>'}
function lvl(s){return chip(s)}
function hh(m){m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(Math.floor(m%60)).padStart(2,"0")}
function cos(h,peak){return Math.cos(2*Math.PI*(h-peak)/24)}
function reading(p,m,noov){return Core.reading(p,m,noov)}
function phOK(v){return v>=6.5&&v<=8.5}
/* Missing data is simulated deterministically by time of day so the chart gaps and the 24 h coverage number agree. */
function missing(p,i){var age=(48-i)*30,ts=(((Math.floor((minutes-age)/30))%48)+48)%48,n=p.nodes[0];
 if(n.seen>30&&age<n.seen)return true;
 if(p.offline&&(p.idx===23||p.idx===38)&&ts>=20&&ts<=32)return true;
 if(p.state==="device"&&ts>=36&&ts<=38)return true;
 if(p.idx%4===1&&ts>=30&&ts<=31)return true;
 if(p.idx%9===4&&ts>=34&&ts<=37)return true;
 return false}
function evalPond(p){var n=p.nodes[0],st=Core.status(p,minutes);n.seen=st.seen;n.batt=st.batt;p.tamper=st.tamper;p.tilt=!!(st.tamper&&(st.tamper.k==="moved"||st.tamper.k==="removed"));p.since=st.since;var r=st.r;p.r=r;
 var s=st.state;      // status rules live in the shared core (sim-core.js) so the farmer app uses the same ones
 p.state=s;
 p.water=st.water;                // last-known water condition: going offline never replaces it
 p.offline=st.offline;p.devBad=st.devBad;p.lastObs=st.rt;p.units=Core.units(p.id);p.nOn=p.units.filter(function(u){return u.st!=="offline"}).length;
 incState(p);
 var ok=0;for(var i=0;i<=48;i++)if(!missing(p,i))ok++;
 p.cov=Math.round(100*ok/49);
 p.risk=p.stock.filter(function(x){return x.role==="main"&&S[x.sp].warn>r.do}).map(function(x){return S[x.sp]});
 p.minorRisk=p.stock.filter(function(x){return x.role==="minor"&&S[x.sp].warn>r.do}).map(function(x){return S[x.sp]});
 var tr=tempRange(p),okN=0,tot=0,dov=[];
 for(var k=0;k<=48;k++){if(missing(p,k))continue;var q=reading(p,minutes-(48-k)*30);tot++;dov.push(q.do);if(q.do>=p.warn&&phOK(q.ph)&&(!tr||(q.t>=tr[0]&&q.t<=tr[1])))okN++}
 p.inr=(tot&&!p.offline)?Math.round(100*okN/tot):null;      // share of the last 24 h of readings inside the species range
 var n2=dov.length;p.trend=(p.offline||n2<8)?null:(function(){var d=(dov[n2-1]+dov[n2-2])/2-(dov[n2-7]+dov[n2-8])/2;return d>0.2?"up":d<-0.2?"down":"flat"})();
 return s}
/* incidents come from the shared engine (core/engine.js): the same IDs, open/recovering state and acknowledgements the farmer app shows.
   A pond that is normal, unseeded and untouched by any scenario has no incidents, so the engine is not run for it (keeps 50 ponds cheap). */
var SEEDED={"PD-103":1,"PD-142":1};
function incState(p){var touched=SEEDED[p.id]||Core.log().some(function(e){return e.pid===p.id})||Core.mixLog().some(function(e){return e.pid===p.id});
 p.incs=(p.state==="normal"&&!touched)?[]:Core.openIncs(p.id);
 /* admin review and farmer "seen" are separate records on each incident; resolution is the incident ending */
 var need=p.incs.filter(Core.incNeedsReview);p.needAck=need;p.ack=p.incs.length>0&&!need.length;
 p.recovering=p.incs.some(function(i){return i.kind==="water"&&i.recovering});
 p.ackBy=null;p.farmerAck=null;p.incs.forEach(function(i){var a=Core.incRevOf(i),f=Core.incAckOf(i);if(a&&(!p.ackBy||a.at>p.ackBy.at))p.ackBy=a;if(f&&(!p.farmerAck||f.at>p.farmerAck.at))p.farmerAck=f});
 p.incId=p.incs.length?p.incs.slice().sort(function(a,b){return (b.kind==="water")-(a.kind==="water")||b.start-a.start})[0].id:null}
function incTag(p){return p.incId?'<div class="psub">'+p.incId+(p.recovering?' · recovering, confirming':'')+(p.incs.length>1?' · +'+(p.incs.length-1)+' more':'')+'</div>':''}
/* the admin reviews incidents one by one; a review never marks any other incident, and never clears the farmer's own unread alert */
function reviewInc(i){return Core.reviewIncs([i],"admin")}
function reviewPond(p){return p.needAck.length?Core.reviewIncs(p.needAck,"admin"):0}
/* ---- alert records: ONE ROW PER UNRESOLVED INCIDENT (recovering ones stay until the engine confirms recovery) ---- */
var LV3={3:"critical",2:"warning",1:"watch"};
function recLevel(i){return i.kind==="water"?(LV3[i.recovering?i.peak:(i.lvNow||i.peak)]||"watch"):(i.dev==="offline"?"offline":"device")}
function recType(i){if(i.kind==="water")return "water";return {offline:"silent",battery:"battery",gps:"gps",tamper:"tamper",sensorcheck:"sensor"}[i.dev]||"silent"}
var SEVRANK={critical:0,warning:1,watch:2,device:3,offline:4};
function alertRecs(){var o=[];P.forEach(function(p){(p.incs||[]).forEach(function(i){o.push({p:p,i:i})})});
 return o.sort(function(a,b){var la=recLevel(a.i),lb=recLevel(b.i);return (a.i.recovering?1:0)-(b.i.recovering?1:0)||SEVRANK[la]-SEVRANK[lb]||b.i.start-a.i.start||a.p.idx-b.p.idx})}
/* "Need attention" = ponds with at least one open WATER incident (recovering ones included). The KPI, its tooltip, its sub-line and its click-through all use this one test. */
function attnLevel(p){var best=null,rk={critical:0,warning:1,watch:2,recovering:3};(p.incs||[]).forEach(function(i){if(i.kind!=="water")return;var s=i.recovering?"recovering":recLevel(i);if(best===null||rk[s]<rk[best])best=s});return best}
function evalAll(){P.forEach(evalPond);Core.flush()}
function counts(){var c={};ORDER.forEach(function(k){c[k]=0});P.forEach(function(p){c[p.state]++});return c}
function activeAlerts(){return alertRecs()}
function actions(p){
 if(p.state==="critical")return ["Turn on the aerator now","Stop feeding","Add fresh water if available","Call the fisheries officer"];
 if(p.state==="warning")return !phOK(p.r.ph)?["Do not add chemicals yet","Call the fisheries officer / technician","Re-check after sunrise"]:["Turn on the aerator","Stop feeding until DO recovers"];
 if(p.state==="watch")return ["Keep the aerator ready","Check again in 30 minutes"];
 if(p.state==="device")return p.tamper?["Check the hub and the pond bank if it is safe to do so","Contact the technician if it does not recover","Water readings are still saved with timestamps"]:["Technician has been notified (battery)"];
 if(p.offline)return ["Check power and 4G signal at the pond","Contact the technician if power and signal are fine"];
 return []}
function line(p){
 var r=p.r;
 if(p.offline)return "Hub silent: no data for "+fmtAge(p.nodes[0].seen)+" (two or more missed uploads). Not the same as a bad reading."+(p.tamper?" Last message before it went quiet: "+tamperLine(p)+".":"");
 if(p.state==="device")return (p.tamper?tamperLine(p):"Hub battery "+p.nodes[0].batt+"%")+". Water readings are within range.";
 if(p.state==="critical"||p.state==="warning"&&p.r.do<p.warn)return "Oxygen "+r.do+" mg/L (warn "+p.warn+", critical "+p.crit+")"+(p.risk.length?" · "+p.risk.map(function(s){return s.en}).join(", ")+" at risk":"");
 if(!phOK(r.ph))return "pH "+r.ph+" outside 6.5–8.5";
 if(p.state==="watch")return "Oxygen "+r.do+" mg/L, close to warn level "+p.warn;
 return "Readings within range"}
function ha(p){return (p.acres*0.4047).toFixed(2)}
function speciesLine(p){var m=p.stock.filter(function(x){return x.role==="main"}).map(function(x){return S[x.sp].en});return m.slice(0,2).join(", ")+(m.length>2?" +"+(m.length-2):"")}
function fmtAge(m){return m<120?m+" min":Math.floor(m/60)+" h "+(m%60)+" min"}
function ago(p){return fmtAge(p.nodes[0].seen)+" ago"}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1)}
function nowM(){return ((minutes%1440)+1440)%1440}
/* ---------- rev 4: device freshness, sampling, tamper (blueprint 4.3, 7.1) ----------
   Hub samples every 5 min (every 1 min while DO is falling toward the alarm level), uploads every 15 min, sends at once on a breach, keeps 7 days if the network is down.
   Fresh <= 20 min; Stale 21-30 min (one upload missed); Silent > 30 min (two missed uploads) = alert to owner and technician. */
function fresh(m){return m<=20?"fresh":m<=30?"stale":"silent"}
var FR={fresh:{l:"Online",i:"check",s:"s-normal"},stale:{l:"Late",i:"clock",s:"s-warning"},silent:{l:"Offline",i:"cloudoff",s:"s-offline dash"}};
function fchip(k){var f=FR[k];return '<span class="chip '+f.s+'">'+ic(f.i,"s14")+f.l+'</span>'}
function nodeSeen(p,n){return n.role==="hub"||p.nodes[0].seen<=30?n.seen:p.nodes[0].seen}
var TK={opened:{l:"hub opened",d:"enclosure (lid) switch triggered"},power:{l:"hub power cut",d:"running on the backup battery"},moved:{l:"hub moved",d:"tilt switch triggered"},removed:{l:"hub removed",d:"tilt and power cut together"},gps:{l:"hub location changed",d:"GPS fix is away from the install point"}};
function tamperLine(p){var t=p.tamper,x=TK[t.k];return cap(x.l)+" ("+x.d+"), "+fmtAge(t.min)+" ago"+(t.gps&&t.gps.m>100?". GPS: about "+t.gps.m+" m from the install point (a hint only)":"")}
function alertType(p){var s=p.state,r=p.r;
 function o(k,x,l,s2,i){return {k:k,x:x,l:l,s:s2||l,i:i}}
 if(s==="offline")return o("silent","silent","Hub silent "+fmtAge(p.nodes[0].seen),"Hub silent","cloudoff");
 if(s==="device")return p.tamper?(p.tamper.k==="gps"?o("gps","gps","GPS: hub "+p.tamper.gps.m+" m from install point",0,"pin"):o("tamper","tamper","Tamper: "+TK[p.tamper.k].l,0,"shield")):o("battery","battery","Hub battery low",0,"battlow");
 if(s==="watch")return o("water","do_watch","Oxygen close to warn level",0,"bubbles");
 if(r.do<p.warn)return o("water",r.do<p.crit?"do_critical":"do_low","Low oxygen",0,"bubbles");
 return o("water","ph","pH out of range",0,"drop")}
/* other simultaneous reasons (water alerts only): shown as a quiet "+N more" in the table and in full in the drawer */
function alertExtras(p){var a=alertType(p),o=[],r=p.r,tr;
 if(p.state==="critical"||p.state==="warning"||p.state==="watch"){
  if(a.x!=="ph"&&!phOK(r.ph))o.push({x:"ph",l:"pH out of range"});
  tr=tempRange(p);if(tr&&r.t>tr[1])o.push({x:"temp_high",l:"Temperature above range"});else if(tr&&r.t<tr[0])o.push({x:"temp_low",l:"Temperature below range"})}
 return o}
/* "What to do now" text comes from PG.ACTIONS in data.js (draft wording, pending expert review). {warn} {crit} {tlo} {thi} are filled from the pond's own thresholds. */
function todoOf(x,p,lang){var t=D.ACTIONS[x],tr=tempRange(p)||[0,0],v={warn:p.warn,crit:p.crit,tlo:tr[0],thi:tr[1]};return t&&t[lang||"en"]?t[lang||"en"].replace(/\{(\w+)\}/g,function(_,k){return v[k]}):""}
function sampling(p){var r=p.r;if(p.offline)return {fast:false,l:"Last known: every 5 min"};
 var fast=(r.do<p.warn+.6&&p.trend!=="up")||(p.trend==="down"&&r.do<p.warn+2)||r.do<p.crit;
 return {fast:fast,l:fast?"Sampling every 1 min while DO falls":"Sampling every 5 min"}}
function bufNote(p){var k=fresh(p.nodes[0].seen);
 if(k==="stale")return "One upload missed. If the next one is also missed (about 30 min in total) a silent-hub alert goes to the owner and the technician.";
 if(k==="silent")return "Silent for "+fmtAge(p.nodes[0].seen)+": owner and technician "+D.TECH[p.district]+" have been alerted. If the hub is still powered it keeps up to 7 days of readings and sends them when the link returns, so this gap may fill in. If it was removed or damaged, those readings may be lost.";
 return "Readings are uploaded on schedule. If the network drops, the hub keeps 7 days of readings and sends them later."}
function toast(m){var t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(hideToast,Math.min(10000,Math.max(6000,m.length*90)))}
function hideToast(){clearTimeout(toast.t);$("#toast").classList.remove("on")}
(function(){var t=$("#toast");t.addEventListener("mouseenter",function(){clearTimeout(toast.t)});t.addEventListener("mouseleave",function(){if(t.classList.contains("on")){clearTimeout(toast.t);toast.t=setTimeout(hideToast,3000)}})})();
function smsText(p){return p.state==="critical"?"[FinSight] "+p.id+": অক্সিজেন "+p.r.do+" mg/L — জরুরি। এয়ারেটর চালু করুন। রিপ্লাই 1 = আমি দেখছি":"[FinSight] "+p.id+": "+line(p)}
function sil(p){var g=S[p.stock[0].sp].group,blue=(g==="Catfish"||g==="Air-breathing"||g==="Prawn");return '<svg class="sil '+(blue?"sil-blue":"sil-green")+(p.offline?" sil-off":"")+'" viewBox="0 0 44 32" aria-hidden="true"><path d="M6 23C3 18 6 12 12 9.500c4-2 6-5.500 12.500-4.500 5 .8 4.500 5 9 6 5.500 1.200 8 5.500 4.500 10C35 25.500 28 27.500 21.500 27 15 27 9 27.500 6 23z"/></svg>'}
/* ---------- chart: reference band, gaps for missing data ---------- */
var PAR={do:{l:"DO",full:"Dissolved oxygen",u:"mg/L",c:"--c-do"},ph:{l:"pH",full:"pH",u:"",c:"--c-ph"},t:{l:"Temp",full:"Temperature",u:"°C",c:"--c-temp"},ec:{l:"EC",full:"Electrical conductivity",u:"µS/cm",c:"--c-ec"},
 tds:{l:"TDS ≈",full:"Total dissolved solids (approximate: EC × 0.5)",u:"mg/L",c:"--c-ec"}};
function series(p,key){var o=[];for(var i=0;i<=48;i++)o.push(missing(p,i)?null:reading(p,minutes-(48-i)*30)[key]);return o}
function niceStep(x){var pw=Math.pow(10,Math.floor(Math.log(x)/Math.LN10)),f=x/pw;return (f<=1?1:f<=2?2:f<=5?5:10)*pw}
function tempRange(p){var lo=-99,hi=99;p.stock.forEach(function(x){if(x.role!=="main")return;var a=S[x.sp].t.split("–");lo=Math.max(lo,+a[0]);hi=Math.min(hi,+a[1])});return lo<=hi?[lo,hi]:null}
var gid=0;
/* ---------- rev 4: history (blueprint 7.1) ----------
   Time axis: minutes from 00:00 today (negative = past). Today = 26 Nov 2026 in the demo. Series are generated deterministically from the pond's own daily cycle plus a slow drift and
   an occasional dawn dip, so the same range always gives the same chart. Full readings are "kept" for 1 year; older data are daily summaries. */
var MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function dayDate(d){return new Date(Date.UTC(2026,10,26+d+Core.dayBase()))}
function fmtD(d){var x=dayDate(d);return x.getUTCDate()+" "+MON[x.getUTCMonth()]}
function fmtDY(d){return fmtD(d)+" "+dayDate(d).getUTCFullYear()}
function isoD(d){var x=dayDate(d);return x.getUTCFullYear()+"-"+pad2(x.getUTCMonth()+1)+"-"+pad2(x.getUTCDate())}
function isoToDay(s){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||"");return m?Math.round((Date.UTC(+m[1],+m[2]-1,+m[3])-Date.UTC(2026,10,26))/864e5):null}
var RANGES=[["today","Today"],["7d","7 days"],["30d","30 days"],["3m","3 months"],["1y","1 year"],["custom","Custom"]];
var RS={dr:{range:"today",from:"",to:""},hr:{range:"7d",from:"",to:""},ah:{range:"3m",from:"",to:""}};
var HC={};
function rinfo(R){var r=R.range,d0,d1,adj="",n;
 if(r==="today"){d0=0;d1=0}
 else if(r==="custom"){d0=isoToDay(R.from);d1=isoToDay(R.to);if(d0==null)d0=-13;if(d1==null)d1=0;
  if(d1>0){d1=0;adj="End date set to today."}if(d0<-730){d0=-730;adj="Start date set to 730 days ago."}if(d0>0)d0=0;
  if(d0>d1){var t=d0;d0=d1;d1=t;adj="Start was after end, so the dates were swapped."}}
 else{n={"7d":7,"30d":30,"3m":91,"1y":365}[r];d0=1-n;d1=0}
 var a=d0*1440,b=d1===0?nowM():(d1+1)*1440-1,days=d1-d0+1,old=d0<-365,bk;
 if(r==="today"||(r==="custom"&&days<=1))bk=15;else if(r==="7d"||(r==="custom"&&days<=10))bk=60;else bk=1440;
 if(old&&bk<1440)bk=1440;
 var mode=r==="today"?"hour":r==="7d"||r==="30d"?"day":r==="3m"?"week":r==="1y"?"month":days<=1?"hour":days<=40?"day":days<=200?"week":"month";
 var label=r==="today"?"Today "+fmtDY(0)+", 00:00 to "+hh(nowM()):(d0===d1?fmtDY(d0):fmtD(d0)+(dayDate(d0).getUTCFullYear()!==dayDate(d1).getUTCFullYear()?" "+dayDate(d0).getUTCFullYear():"")+" to "+fmtDY(d1)+" ("+days+" days)");
 var what=bk===15?"15-minute points (each the average of three 5-minute readings), with min–max band":bk===60?"hourly averages with min–max band":"daily averages with min–max band";
 var note=(old?"Older than 1 year: daily summaries only. ":"")+(adj?adj+" ":"");
 return {a:a,b:b,bk:bk,days:days,label:label,what:what,note:note,mode:mode,range:r,short:r==="today"?"since 00:00":r==="custom"?days+" days":RANGES.filter(function(x){return x[0]===r})[0][1]}}
function rangeCtl(id,R){var cus=R.range==="custom",ri=rinfo(R),mn=isoD(-730),mx=isoD(0);
 return '<div class="rc" role="group" aria-label="Time range"><div class="rc-seg">'+RANGES.map(function(r){return '<button type="button" class="tbtn" data-rc="'+id+'" data-rng="'+r[0]+'" aria-pressed="'+(R.range===r[0])+'">'+r[1]+'</button>'}).join("")+'</div>'+
  (cus?'<div class="rc-dates"><div class="rc-f"><label for="'+id+'-from">From</label><input type="date" id="'+id+'-from" data-rc="'+id+'" data-end="from" value="'+(R.from||isoD(-13))+'" min="'+mn+'" max="'+mx+'"></div><div class="rc-f"><label for="'+id+'-to">To</label><input type="date" id="'+id+'-to" data-rc="'+id+'" data-end="to" value="'+(R.to||isoD(0))+'" min="'+mn+'" max="'+mx+'"></div></div>':"")+
  '<p class="rc-note">'+esc(ri.label)+(ri.note?" · "+esc(ri.note):"")+'</p></div>'}
function gapAt(p,t){var day=Math.floor(t/1440),m=t-day*1440,n=p.nodes[0];
 if(day===0&&n.seen>30&&m>nowM()-n.seen)return true;
 if(day<0&&((-day)+p.idx*2)%37===0&&m>=600&&m<780)return true;
 return false}
function hv(p,t,key){var day=Math.floor(t/1440),m=t-day*1440,r=reading(p,m,day!==0);if(day===0)return key==="tds"?r.tds:r[key];
 var dd=Math.sin(day*.55+p.idx*1.3),se=1-Math.cos(2*Math.PI*day/365),dip=((-day)*5+p.idx*3)%23===0?1.6*Math.max(0,Math.cos(2*Math.PI*(m/60-5.5)/24)):0;
 if(key==="do")return Math.max(.3,r1(r.do+.5*dd-.35*se-dip));
 if(key==="ph")return r1(r.ph+.12*dd);
 if(key==="t")return r1(r.t+1.1*se+.6*dd);
 var ec=Math.round(r.ec+20*dd);return key==="tds"?Math.round(ec/2):ec}
function buildPts(p,key,ri){var ck=p.id+"|"+key+"|"+ri.a+"|"+ri.b+"|"+ri.bk,c=HC[ck];if(c)return c;
 var out=[],step=ri.bk>=1440?120:5;
 for(var t0=ri.a;t0<=ri.b;t0+=ri.bk){var t1=Math.min(t0+ri.bk,ri.b+1),s=0,n=0,mn=1e9,mx=-1e9;
  for(var t=t0;t<t1;t+=step){if(gapAt(p,t))continue;var v=hv(p,t,key);s+=v;n++;if(v<mn)mn=v;if(v>mx)mx=v}
  out.push(n?{t:t0,avg:s/n,min:mn,max:mx,n:n}:{t:t0,avg:null,min:null,max:null,n:0})}
 if(Object.keys(HC).length>600)HC={};HC[ck]=out;return out}
function mergePts(list){if(list.length===1)return list[0];var out=[];
 for(var i=0;i<list[0].length;i++){var s=0,c=0,mn=1e9,mx=-1e9,n=0;list.forEach(function(L){var q=L[i];if(q.n){s+=q.avg;c++;if(q.min<mn)mn=q.min;if(q.max>mx)mx=q.max;n+=q.n}});
  out.push(c?{t:list[0][i].t,avg:s/c,min:mn,max:mx,n:n}:{t:list[0][i].t,avg:null,min:null,max:null,n:0})}
 return out}
function fv(key,v){return key==="ec"||key==="tds"?String(Math.round(v)):(Math.round(v*10)/10).toFixed(1)}
function fmtT(t,bk){var day=Math.floor(t/1440);return bk>=1440?fmtD(day):fmtD(day)+" "+hh(t-day*1440)}
function pUnit(bk){return bk>=1440?"days":bk>=60?"hours":"15-minute periods"}
function chartH(pts,o){var par=o.par,w=o.w,h=o.h||170,L=o.key==="ec"||o.key==="tds"?44:36,Rr=8,T=10,B=26,iw=w-L-Rr,ih=h-T-B,id=++gid,N=pts.length,nums=[];
 pts.forEach(function(q){if(q.n){nums.push(q.min);nums.push(q.max)}});
 if(!nums.length)return '<div class="muted nodatamsg">No readings in this period. This is a data gap, not a bad reading.</div>';
 var lo=Math.min.apply(0,nums),hi=Math.max.apply(0,nums),warnL=null;
 if(o.warn!=null&&o.warn>=lo-1.2&&o.warn<=hi+1.2){warnL=o.warn;lo=Math.min(lo,o.warn);hi=Math.max(hi,o.warn)}
 var span=Math.max(hi-lo,{do:1.5,ph:.6,t:2,tds:40,ec:80}[o.key]||.5),step=niceStep(span/5),y0=Math.floor((lo-span*.05)/step+1e-9)*step,y1=Math.ceil((hi+span*.05)/step-1e-9)*step;
 if(o.key==="do")y0=Math.max(0,y0);
 var X=function(i){return N>1?L+i*iw/(N-1):L+iw/2},Y=function(v){return T+(y1-v)/(y1-y0)*ih},dp=step<1?1:0,s='',i,f1=function(n){return n.toFixed(1)};
 s+='<defs><linearGradient id="cg'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--chart-line)" stop-opacity=".10"/><stop offset="1" stop-color="var(--chart-line)" stop-opacity=".02"/></linearGradient><pattern id="hp'+id+'" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="var(--line)" stroke-width="2" opacity=".55"/></pattern></defs>';
 for(var v=y0;v<=y1+step/1000;v+=step){var yy=Y(v).toFixed(1);s+='<line class="gl" x1="'+L+'" x2="'+(w-Rr)+'" y1="'+yy+'" y2="'+yy+'"/><text x="'+(L-8)+'" y="'+(+yy+4)+'" text-anchor="end">'+v.toFixed(dp)+'</text>'}
 if(warnL!=null){var wy=Y(warnL).toFixed(1);s+='<line x1="'+L+'" x2="'+(w-Rr)+'" y1="'+wy+'" y2="'+wy+'" stroke="var(--warn-line)" stroke-width="1.2" stroke-dasharray="4 3"/><text x="'+(w-Rr-2)+'" y="'+(wy-4)+'" text-anchor="end" class="warnlbl">warn level '+warnL+'</text>'}
 i=0;while(i<N){if(!pts[i].n){var a=i;while(i<N&&!pts[i].n)i++;var b=i-1,xa=X(Math.max(a-1,0)),xb=X(Math.min(b+1,N-1));
   s+='<rect x="'+xa.toFixed(1)+'" y="'+T+'" width="'+Math.max(2,xb-xa).toFixed(1)+'" height="'+ih+'" fill="url(#hp'+id+')"/>';
   if(xb-xa>56)s+='<text class="nodata" x="'+((xa+xb)/2).toFixed(1)+'" y="'+(T+14)+'" text-anchor="middle">No data</text>'}else i++}
 i=0;var lastI=-1,smo=N<=200;
 while(i<N){if(pts[i].n){var st=i,top=[],bot=[],av=[];while(i<N&&pts[i].n){var q=pts[i];top.push([X(i),Y(q.max)]);bot.push([X(i),Y(q.min)]);av.push([X(i),Y(q.avg)]);lastI=i;i++}
   if(av.length>1){var d=smo?smooth(av):"M"+av.map(function(z){return f1(z[0])+","+f1(z[1])}).join("L");
    if(o.band)s+='<path class="band" d="M'+top.map(function(z){return f1(z[0])+","+f1(z[1])}).join("L")+"L"+bot.reverse().map(function(z){return f1(z[0])+","+f1(z[1])}).join("L")+'Z"/>';
    s+='<path d="'+d+'L'+f1(av[av.length-1][0])+','+f1(Y(y0))+'L'+f1(av[0][0])+','+f1(Y(y0))+'Z" fill="url(#cg'+id+')"/><path d="'+d+'" fill="none" stroke="var(--chart-line)" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round"/>'}
   else s+='<circle cx="'+f1(av[0][0])+'" cy="'+f1(av[0][1])+'" r="3" fill="var(--chart-line)"/>'}else i++}
 if(lastI>=0)s+='<circle cx="'+X(lastI).toFixed(1)+'" cy="'+Y(pts[lastI].avg).toFixed(1)+'" r="4.5" fill="var(--chart-dot)" stroke="var(--chart-dot-ring)" stroke-width="1.5"/>';
 if(N<=200)for(i=0;i<N;i++)if(pts[i].n){var q2=pts[i];s+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(q2.avg).toFixed(1)+'" r="7" fill="transparent"><title>'+fmtT(q2.t,o.bk)+' · '+fv(o.key,q2.avg)+(par.u?' '+par.u:'')+(q2.min!==q2.max?' (min '+fv(o.key,q2.min)+', max '+fv(o.key,q2.max)+')':'')+'</title></circle>'}
 for(var k=0;k<5;k++){var ix=N>1?Math.round(k*(N-1)/4):0,tq=pts[ix].t,lab=o.bk<1440&&o.ri.days<=1?hh(tq):fmtD(Math.floor(tq/1440));
  s+='<text x="'+X(ix).toFixed(1)+'" y="'+(h-8)+'" text-anchor="'+(k===0?"start":k===4?"end":"middle")+'">'+lab+'</text>'}
 return '<svg class="chart" data-vbw="'+w+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(o.alt)+'">'+s+'</svg>'}
function sumTxt(pts,o){var q=pts.filter(function(x){return x.n});if(!q.length)return "No readings in this period. This is a data gap, not a bad reading.";
 var mn=q.reduce(function(a,b){return b.min<a.min?b:a}),mx=q.reduce(function(a,b){return b.max>a.max?b:a}),s=0,c=0,u=o.par.u?" "+o.par.u:"",on=o.bk>=1440?"on ":"at ";
 q.forEach(function(x){s+=x.avg*x.n;c+=x.n});
 var t=o.par.full+", "+o.ri.label+": lowest "+fv(o.key,mn.min)+u+" "+on+fmtT(mn.t,o.bk)+", highest "+fv(o.key,mx.max)+u+" "+on+fmtT(mx.t,o.bk)+", average "+fv(o.key,s/c)+u+". ";
 if(o.warn!=null){var b=q.filter(function(x){return x.min<o.warn}).length;t+=b+" of "+pts.length+" "+pUnit(o.bk)+" had a reading below this pond's warn level ("+o.warn+" "+o.par.u+"). "}
 var gaps=pts.length-q.length;if(gaps)t+=gaps+" "+pUnit(o.bk)+" with no data (hatched). ";
 return t+"Resolution: "+o.ri.what+"."}
function grpKey(t,mode,a){var day=Math.floor(t/1440);
 if(mode==="hour")return [Math.floor(t/60),fmtD(day)+" "+hh(Math.floor(t/60)*60-day*1440)];
 if(mode==="day")return [day,fmtD(day)];
 if(mode==="week"){var w=Math.floor((day-Math.floor(a/1440))/7);return [w,"Week of "+fmtD(Math.floor(a/1440)+w*7)]}
 var x=dayDate(day);return [x.getUTCFullYear()*12+x.getUTCMonth(),MON[x.getUTCMonth()]+" "+x.getUTCFullYear()]}
function tblRows(pts,o){var rows=[],map={};
 pts.forEach(function(q){var g=grpKey(q.t,o.ri.mode,o.ri.a),r=map[g[0]];if(!r){r=map[g[0]]={l:g[1],s:0,n:0,mn:1e9,mx:-1e9};rows.push(r)}if(q.n){r.s+=q.avg*q.n;r.n+=q.n;if(q.min<r.mn)r.mn=q.min;if(q.max>r.mx)r.mx=q.max}});
 return rows}
function tblHtml(pts,o,id){var u=o.par.u?" ("+o.par.u+")":"",rows=tblRows(pts,o),per={hour:"Hour",day:"Day",week:"Week",month:"Month"}[o.ri.mode];
 return '<div class="tw simple" id="tbl-'+id+'" data-keep="tbl-'+id+'" tabindex="0" role="region" aria-label="Data table: '+esc(o.par.full)+', '+esc(o.ri.label)+', scrollable"><table><thead><tr><th>'+per+'</th><th class="num">Lowest'+u+'</th><th class="num">Average'+u+'</th><th class="num">Highest'+u+'</th></tr></thead><tbody>'+
  rows.map(function(r){return r.n?'<tr><td>'+r.l+'</td><td class="num">'+fv(o.key,r.mn)+'</td><td class="num">'+fv(o.key,r.s/r.n)+'</td><td class="num">'+fv(o.key,r.mx)+'</td></tr>':'<tr><td>'+r.l+'</td><td class="num muted" colspan="3">No data</td></tr>'}).join("")+'</tbody></table></div>'}
var TBL={dr:false,hr:false};
function tblBtn(id){return '<button type="button" class="tbtn tblbtn" data-tbl="'+id+'" aria-expanded="'+TBL[id]+'" aria-controls="tbl-'+id+'">'+ic("list","s16")+(TBL[id]?"Hide data table":"Show data table")+'</button>'}
function smooth(pts){var f=function(n){return n.toFixed(1)};
 if(pts.length<3)return "M"+pts.map(function(q){return f(q[0])+","+f(q[1])}).join("L");
 var d="M"+f(pts[0][0])+","+f(pts[0][1]);
 for(var i=0;i<pts.length-1;i++){var a=pts[i-1]||pts[i],b=pts[i],c=pts[i+1],e=pts[i+2]||c;
  d+="C"+[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6,c[0],c[1]].map(f).join(",")}
 return d}
function chartW(){var d=$("#drawer"),W=d&&d.clientWidth?d.clientWidth:520,pad=W<=640?16:20;return Math.max(260,Math.round(W-2*pad-2*16-2))}
/* Evidence-based monitoring note: plain statements computed from the readings, no automatic action */
function insight(p){
 if(p.offline)return "No readings for "+p.nodes[0].seen+" min. A missing reading is not a bad reading: water alerts are paused until data returns. Check power and 4G signal at the pond.";
 var v=series(p,"do"),n=[];v.forEach(function(x,i){if(x!=null)n.push({v:x,i:i})});if(!n.length)return "No oxygen readings in the last 24 h.";
 var last=n[n.length-1],diff=r1(last.v-p.warn),mn=n.reduce(function(a,b){return b.v<a.v?b:a}),t=[];
 t.push("Dissolved oxygen is "+last.v+" mg/L, "+(diff>=0?diff+" above":(-diff)+" below")+" this pond's warn level ("+p.warn+" mg/L).");
 var rec=n.slice(-7);if(rec.length>3){var d=r1(rec[rec.length-1].v-rec[0].v);t.push(Math.abs(d)<0.2?"It has been steady over the last 3 hours.":"Over the last 3 hours it has "+(d>0?"risen":"fallen")+" by "+Math.abs(d)+" mg/L.")}
 t.push("Lowest reading in 24 h: "+mn.v+" mg/L at "+hh(minutes-(48-mn.i)*30)+". Oxygen normally reaches its lowest point just before sunrise.");
 if(p.cov<100)t.push("Data coverage is "+p.cov+"% because some readings are missing.");
 return t.join(" ")}
function shortNote(p){
 if(p.offline)return "No readings for "+p.nodes[0].seen+" min. A missing reading is not a bad reading, so water alerts are paused until data returns. Check power and 4G signal.";
 var v=series(p,"do"),n=[];v.forEach(function(x,i){if(x!=null)n.push({v:x,i:i})});if(!n.length)return "No oxygen readings in the last 24 h.";
 var last=n[n.length-1],diff=r1(last.v-p.warn),mn=n.reduce(function(a,b){return b.v<a.v?b:a});
 var t="Oxygen is "+last.v+" mg/L, "+(diff>=0?diff+" above":(-diff)+" below")+" this pond's warn level ("+p.warn+" mg/L). ";
 var rec=n.slice(-7);if(rec.length>3){var d=r1(rec[rec.length-1].v-rec[0].v);t+=Math.abs(d)<0.2?"Steady for 3 hours; ":(d>0?"Up ":"Down ")+Math.abs(d)+" in 3 hours; "}
 t+="lowest in 24 h was "+mn.v+" at "+hh(minutes-(48-mn.i)*30)+".";return t}
/* ---------- Bangladesh map ---------- */
var BM=D.BDMAP,MW=BM.w,MH=BM.h;
function mer(l){return Math.log(Math.tan(Math.PI/4+l*Math.PI/360))}
/* lon/lat to the SVG's own coordinates (the SVG is a Mercator crop with the geo box stored in data.js) */
function mx(lon){return (lon-BM.L)/(BM.R-BM.L)*MW}function my(lat){return (mer(BM.T)-mer(lat))/(mer(BM.T)-mer(BM.B))*MH}
/* land polygons parsed from the division paths (relative "m ... z" data), used to keep every pin on land */
var LAND=null;
function landPolys(){if(LAND)return LAND;LAND=[];BM.divs.forEach(function(v){var t=v.d.match(/[mz]|-?\d*\.?\d+/g),x=0,y=0,sx=0,sy=0,cur=null,mv=false,i=0;
 while(i<t.length){var k=t[i];if(k==="z"){if(cur)LAND.push(cur);cur=null;x=sx;y=sy;i++;continue}if(k==="m"){mv=true;i++;continue}
  x+=+t[i];y+=+t[i+1];i+=2;if(mv){sx=x;sy=y;cur=[[x,y]];mv=false}else cur.push([x,y])}
 if(cur)LAND.push(cur)});return LAND}
function onLand(x,y){return landPolys().some(function(q){var c=false,j=q.length-1;for(var i=0;i<q.length;j=i++){if((q[i][1]>y)!==(q[j][1]>y)&&x<(q[j][0]-q[i][0])*(y-q[i][1])/(q[j][1]-q[i][1])+q[i][0])c=!c}return c})}
function onLandSafe(x,y){var m=7;return onLand(x,y)&&onLand(x+m,y)&&onLand(x-m,y)&&onLand(x,y+m)&&onLand(x,y-m)}
var PXY={};
/* a pin whose jittered position falls outside the outline (or on its edge) is moved toward its district centre until it is safely inside */
function pinXY(p){var r=PXY[p.id];if(r)return r;var c=D.DISTRICTS[p.district],x=mx(p.lon),y=my(p.lat);
 if(!onLandSafe(x,y)){var cx=mx(c.lon),cy=my(c.lat),t;for(t=.1;t<=1.001;t+=.1){var nx=x+(cx-x)*t,ny=y+(cy-y)*t;if(onLandSafe(nx,ny)){x=nx;y=ny;break}}if(t>1.001){x=cx;y=cy}}
 return PXY[p.id]=[x,y]}
/* status shapes: colour + distinct silhouette + text label (WCAG 1.4.1). Same shapes in the legend. */
function shapeFor(st,r){
 if(st==="watch")return '<rect class="shape" x="'+(-r)+'" y="'+(-r)+'" width="'+2*r+'" height="'+2*r+'" rx="2" fill="'+ST.watch.c+'"/>';
 if(st==="warning")return '<path class="shape" d="M0,'+(-1.2*r).toFixed(1)+'L'+(1.15*r).toFixed(1)+','+(.95*r).toFixed(1)+'L'+(-1.15*r).toFixed(1)+','+(.95*r).toFixed(1)+'Z" fill="'+ST.warning.c+'"/>';
 if(st==="critical"){var a=.32*r*1.25,b=r*1.25;return '<path class="shape" transform="rotate(45)" d="M'+(-a)+','+(-b)+'L'+a+','+(-b)+'L'+a+','+(-a)+'L'+b+','+(-a)+'L'+b+','+a+'L'+a+','+a+'L'+a+','+b+'L'+(-a)+','+b+'L'+(-a)+','+a+'L'+(-b)+','+a+'L'+(-b)+','+(-a)+'L'+(-a)+','+(-a)+'Z" fill="'+ST.critical.c+'"/>'}
 if(st==="device")return '<path class="shape" d="M0,'+(-1.25*r).toFixed(1)+'L'+(1.25*r).toFixed(1)+',0L0,'+(1.25*r).toFixed(1)+'L'+(-1.25*r).toFixed(1)+',0Z" fill="'+ST.device.c+'"/>';
 if(st==="offline")return '<circle class="shape ringed" r="'+r+'" fill="none" stroke="'+ST.offline.c+'"/>';
 return '<circle class="shape" r="'+r+'" fill="'+ST.normal.c+'"/>'}
function bdMap(sel,nl){var base=BM.divs.map(function(v){return '<path id="bd-'+v.id+'" d="'+v.d+'"/>'}).join(""),use=function(c){return '<g class="'+c+'">'+BM.divs.map(function(v){return '<use href="#bd-'+v.id+'"/>'}).join("")+'</g>'};
 var pins=P.slice().sort(function(a,b){return ORDER.indexOf(b.state)-ORDER.indexOf(a.state)}).map(function(p){var big=p.state!=="normal",r=p.id===sel?9:big?7:6,q=pinXY(p);
  return '<g class="pin" data-pond="'+p.id+'" transform="translate('+q[0].toFixed(1)+','+q[1].toFixed(1)+')" tabindex="0" role="button" aria-label="'+p.id+', '+esc(p.farmer)+', '+ST[p.state].l+'. Open pond details"><title>'+p.id+" · "+esc(p.farmer)+" · "+ST[p.state].l+'</title><circle class="pin-hit" r="12"/>'+shapeFor(p.state,r)+'</g>'}).join("");
 var labels=Object.keys(D.DISTRICTS).map(function(k){var q=P.filter(function(p){return p.district===k}).map(pinXY),x0=Math.min.apply(0,q.map(function(z){return z[0]})),x1=Math.max.apply(0,q.map(function(z){return z[0]})),y0=Math.min.apply(0,q.map(function(z){return z[1]})),y1=Math.max.apply(0,q.map(function(z){return z[1]})),sd=DLBL[k]||"top",x=(x0+x1)/2,y=y0-16,a="middle";
  if(sd==="bottom")y=y1+26;if(sd==="left"){x=x0-16;y=(y0+y1)/2+4;a="end"}if(sd==="right"){x=x1+16;y=(y0+y1)/2+4;a="start"}
  return '<text class="dlbl" x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'">'+k+'</text>'}).join("");
 return '<svg class="map" data-vbw="'+MW+'" viewBox="0 0 '+MW+' '+MH+'" role="group" aria-label="Pond status map of Bangladesh. Each pond is a pin; its shape and the legend show its status."><defs>'+base+'</defs><g aria-hidden="true">'+use("bd-out")+use("bd-fill")+'</g>'+labels+pins+'</svg>'+(nl?'':legend())}
var DLBL={Rangpur:"top",Bogura:"left",Mymensingh:"top",Cumilla:"right",Jashore:"left",Khulna:"bottom"};
function legend(){return '<div class="legend" aria-label="Map legend: status shapes">'+ORDER.map(function(s){return '<span><svg viewBox="-9 -9 18 18" aria-hidden="true" focusable="false">'+shapeFor(s,5)+'</svg>'+ST[s].l+'</span>'}).join("")+'</div>'}
/* ---------- shared pieces ---------- */
function offlineDevices(){var n=0;P.forEach(function(p){(p.units||[]).forEach(function(u){if(u.st==="offline")n++})});return n}
function kpiData(){var c=counts(),at={critical:0,warning:0,watch:0,recovering:0},att=0,inr=P.filter(function(p){return p.water==="normal"}).length,tot=0,on=0;
 P.forEach(function(p){var a=attnLevel(p);if(a){att++;at[a]++}});
 P.forEach(function(p){(p.units||[]).forEach(function(u){tot++;if(u.st!=="offline")on++})});var iw=0,id=0;P.forEach(function(p){(p.incs||[]).forEach(function(i){if(i.kind==="water")iw++;else id++})});
 return {c:c,at:at,att:att,inr:inr,tot:tot,on:on,iw:iw,id:id,inc:iw+id}}
/* subtle corner patterns for the four KPI cards (decorative, behind the text) */
var KPAT=(function(){function w(b){return '<svg class="kpat" viewBox="0 0 208 208" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">'+b+'</svg>'}
 /* v42: 208-unit box = 3x the v41 area at the same units-to-px scale, so stroke stays ~1.5px and density per area is unchanged */
 var rip="",c="",d="",a="",i,x,y;
 for(i=1;i<=9;i++)rip+='<circle cx="208" cy="208" r="'+(i*20)+'"/>';
 for(i=0;i<8;i++){y=196-i*18;c+='<path d="M'+(i%2?-26:0)+' '+y+' q26 -16 52 0 t52 0 t52 0 t52 0 t52 0"/>'}
 for(x=0;x<9;x++)for(y=0;y<9;y++)d+='<circle cx="'+(48+x*20)+'" cy="'+(48+y*20)+'" r="2" fill="currentColor" stroke="none"/>';
 [20,40,60,80,100,120,140].forEach(function(r){var k=r*.7071;a+='<path d="M'+(208-k).toFixed(1)+' '+(208-k).toFixed(1)+' A'+r+' '+r+' 0 0 1 '+(208+k).toFixed(1)+' '+(208-k).toFixed(1)+'"/>'});
 a+='<circle cx="208" cy="208" r="3.5" fill="currentColor" stroke="none"/>';
 return {k1:w(rip),k2:w(c),k3:w(d),k4:w(a),k5:w(rip),k6:w(a)}})();
function kpis(clickable,more){var k=kpiData(),n=P.length,dn=Object.keys(D.DISTRICTS).length,pct=function(x){return Math.round(100*x/n)+"% of ponds"};
 function card(cls,icn,l,v,sub,st,tip){var inner=KPAT[cls]+'<span class="kic">'+ic(icn,"s24")+'</span><span class="kl">'+l+'</span><span class="kn">'+v+'</span><span class="ks">'+sub+'</span>',t=tip?' title="'+tip+'"':"";
  return st&&clickable?'<button class="kpi '+cls+(F.state===st&&st!=="all"?" on":"")+'" data-kpi="'+st+'" aria-pressed="'+(F.state===st&&st!=="all")+'"'+t+'>'+inner+'</button>':'<div class="kpi '+cls+'"'+t+'>'+inner+'</div>'}
 var off=offlineDevices();
 var tot=card("k1","wave2","Total ponds",n,"Across "+dn+" districts","all","Every pond in the network."),
  att=card("k3","alert","Need attention",pad2(k.att),"ponds: "+k.at.critical+" critical · "+k.at.warning+" warning · "+k.at.watch+" watch"+(k.at.recovering?" · "+k.at.recovering+" recovering":""),"attention","Ponds with at least one open water incident, including ones still recovering. Device problems are counted separately. Select to list these ponds."),
  inc='<a class="kpi k6" href="#/alerts" title="Water and device incidents that are not resolved yet. One incident can cover many readings.">'+KPAT.k6+'<span class="kic">'+ic("bell","s24")+'</span><span class="kl">Open incidents</span><span class="kn">'+pad2(k.inc)+'</span><span class="ks">'+k.iw+' water · '+k.id+' device</span></a>',
  od=(clickable?'<button class="kpi k5" data-kdev="silent" title="Monitoring devices and extra sensors with no upload for over 30 minutes. Opens the Ponds list filtered to ponds with a silent device.">':'<div class="kpi k5" title="Monitoring devices and extra sensors with no upload for over 30 minutes.">')+KPAT.k5+'<span class="kic">'+ic("cloudoff","s24")+'</span><span class="kl">Offline devices</span><span class="kn">'+pad2(off)+'</span><span class="ks">No upload for over 30 min</span>'+(clickable?'</button>':'</div>');
 return '<div class="kpis">'+tot+att+inc+od+'</div>'}
function head(title,lead,extra,tip){return '<div class="page-head"><div class="ttl'+(tip?' has-tip':'')+'"><h1>'+title+'</h1>'+(tip||"")+'</div>'+(extra||"")+'</div>'}
function banner(t){return '<div class="banner">'+ic("info","s20")+'<div>'+t+'</div></div>'}
function covBar(p){var f=Math.round(p.cov/5),cls=p.offline?"none":p.cov<90?"low":"",b="";for(var i=0;i<20;i++)b+='<i class="'+(i<f?"f":"")+'"></i>';
 return '<div class="cov" title="Share of expected readings received in the last 24 h "><b>'+p.cov+'%</b><div class="segbar '+cls+'" aria-hidden="true">'+b+'</div></div>'}
function devChip(p){var n=p.nodes[0],tot=p.nodes.length,on=p.nOn,cls=p.state==="device"?"s-device":p.offline?"s-offline":"",sub=p.state==="device"?(p.tamper?cap(TK[p.tamper.k].l):"Battery "+n.batt+"%"):p.offline?"No signal":"";
 return '<span class="devchip '+cls+'" title="'+on+' of '+tot+' nodes reporting">'+ic("radio","s14")+on+'/'+tot+'</span>'+(sub?'<div class="psub">'+sub+'</div>':"")}
/* ---------- views ---------- */
var F={state:"all",district:"all",species:"all",dev:"all",prot:"all",q:"",sort:"update",page:1,sel:null,param:"do",jump:false,more:false};
var PER=10;
/* ---------- alerts table (Overview) ---------- */
var AP={page:1},APER=10;
function paramLevels(p){var r=p.r,off=p.offline,tr=tempRange(p),o={};
 if(off){["do","ph","t","ec"].forEach(function(k){o[k]={miss:true}});return o}
 o.do=r.do<p.crit?{l:"crit",t:"Critical: below "+p.crit+" mg/L"}:r.do<p.warn?{l:"warn",t:"Below warn level "+p.warn+" mg/L"}:r.do-p.warn<.6?{l:"warn",t:"Close to warn level "+p.warn+" mg/L"}:{l:"ok",t:"Within range"};
 o.ph=phOK(r.ph)?{l:"ok",t:"Within range 6.5–8.5"}:{l:"warn",t:"Outside range 6.5–8.5"};
 o.t=(tr&&(r.t<tr[0]||r.t>tr[1]))?{l:"warn",t:"Outside species range "+tr[0]+"–"+tr[1]+" °C"}:{l:"ok",t:"Within range"};
 o.ec={l:"ok",t:"No alert level set for EC"};
 return o}
function pvCell(name,val,unit,lv){
 if(lv.miss)return '<span class="pv none" title="'+name+': no current reading"><span aria-hidden="true">—</span><span class="sr">'+name+': no current reading</span></span>';
 var txt=lv.l==="crit"?"critical":lv.l==="warn"?"outside range":"";
 var icn="";
 return '<span class="pv '+lv.l+'" title="'+name+' '+val+(unit?" "+unit:"")+': '+lv.t+'">'+icn+'<b>'+val+'</b>'+(unit?'<span class="pu">'+unit+'</span>':"")+(txt?'<span class="sr"> ('+name+' '+txt+': '+lv.t+')</span>':"")+'</span>'}
function adminNote(p){var m=D.MESSAGES.filter(function(x){return x.scope.indexOf("Pond "+p.id)===0})[0];return m?{when:m.when,text:m.text}:null}
/* quiet context line: the readings and duration behind the alert (no instruction in it) */
function alertCtx(p){
 var r=p.r,n=p.nodes[0],since=p.since?" for "+p.since+" min":"";
 if(p.offline)return "No data for "+fmtAge(n.seen)+" (2+ missed uploads). "+(p.tamper?"Last message: "+tamperLine(p)+". ":"")+"Technician for "+p.district+": "+D.TECH[p.district]+". Water alerts paused.";
 if(p.state==="device")return (p.tamper?tamperLine(p):"Hub battery "+n.batt+"%")+"; water readings in range.";
 var risk=p.risk.length?"; "+p.risk[0].en+(p.risk.length>1?" +"+(p.risk.length-1):"")+" at risk":"";
 if(r.do<p.crit)return "DO "+r.do+" mg/L, below critical "+p.crit+since+risk;
 if(r.do<p.warn)return "DO "+r.do+" mg/L, below warn "+p.warn+since+risk;
 if(!phOK(r.ph))return "pH "+r.ph+" outside 6.5–8.5"+since;
 return "DO "+r.do+" mg/L, close to warn "+p.warn+since}
/* Alert cell: one plain-text reason, no icon. Extra reasons are a quiet "+N more" (full text for screen readers, instructions in the drawer). */
function alertCell(p){var a=alertType(p),ex=alertExtras(p);
 return esc(a.s)+incTag(p)+(ex.length?'<span class="amore"> +'+ex.length+' more<span class="sr">: '+esc(ex.map(function(e){return e.l}).join(", "))+'</span></span>':"")}
/* What to do now: instruction first, then readings and duration (quiet), then any admin note (Bangla) as a secondary line */
function todoCell(p){var t=todoOf(alertType(p).x,p),a=adminNote(p);
 return '<span class="todo-t">'+esc(t)+'</span><span class="todo-c">'+esc(alertCtx(p))+'</span>'+(a?'<span class="todo-a">Admin note, '+esc(a.when)+'<span lang="bn">'+esc(a.text)+'</span></span>':"")}
/* ---------- row actions: one 3-dot button per row opens a shared, fixed-position menu (never clipped by the table wrapper) ---------- */
var AM={btn:null,el:null};
function kebab(p,ack,inc){return '<button type="button" class="kebab" data-amenu="'+p.id+'"'+(inc?' data-minc="'+inc+'"':'')+(ack?' data-amack="1"':'')+' aria-haspopup="menu" aria-expanded="false" aria-controls="amenu" aria-label="Actions for '+p.id+'">'+ic("more","dots")+'</button>'}
/* the menu sits in a labelled region (hidden while closed) so it is never content outside a landmark */
function amEl(){if(!AM.el){var h=document.createElement("div");h.className="amhost";h.setAttribute("role","region");h.setAttribute("aria-label","Row actions");h.hidden=true;var m=document.createElement("div");m.id="amenu";m.className="amenu";m.setAttribute("role","menu");m.hidden=true;h.appendChild(m);document.body.appendChild(h);AM.el=m}return AM.el}
function amItems(){return AM.el?$$('[role="menuitem"]',AM.el):[]}
function placeAM(){var b=AM.btn,m=AM.el,r=b.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=window.innerHeight,bn=$("#bottomnav"),res=8;
 if(bn&&getComputedStyle(bn).display!=="none")res+=bn.getBoundingClientRect().height;
 var w=m.offsetWidth,h=m.offsetHeight,left=r.right-w,top=r.bottom+4;
 if(left+w>vw-8)left=vw-8-w;if(left<8)left=8;
 if(top+h>vh-res){top=r.top-h-4;if(top<8)top=Math.max(8,vh-res-h)}
 m.style.left=Math.round(left)+"px";m.style.top=Math.round(top)+"px"}
function openAM(btn,last){if(AM.btn)closeAM();var id=btn.dataset.amenu,m=amEl();AM.btn=btn;AM.t=Date.now();btn.setAttribute("aria-expanded","true");m.dataset.pond=id;m.dataset.inc=btn.dataset.minc||"";m.setAttribute("aria-label","Actions for "+id);
 m.innerHTML='<button type="button" role="menuitem" class="amitem" tabindex="-1" data-amact="msg">'+ic("msg","s16")+'Message owner</button><button type="button" role="menuitem" class="amitem" tabindex="-1" data-amact="open">'+ic("eye","s16")+'View details</button>'+(btn.dataset.amack?'<button type="button" role="menuitem" class="amitem" tabindex="-1" data-amact="ack">'+ic("check","s16")+'Mark reviewed</button>':"");
 m.parentNode.hidden=false;m.hidden=false;placeAM();var it=amItems();it[last?it.length-1:0].focus({preventScroll:true})}
function closeAM(ret){var b=AM.btn;if(!b)return;AM.btn=null;AM.el.hidden=true;AM.el.parentNode.hidden=true;b.setAttribute("aria-expanded","false");if(ret&&b.isConnected)b.focus({preventScroll:true})}
function recIssue(r){var i=r.i,p=r.p;
 if(i.kind==="water"){var k=i.key;
  if(k==="do"){var l=recLevel(i);return l==="critical"?"Oxygen critically low":l==="warning"?"Low oxygen":"Oxygen close to warn level"}
  return {"ph:low":"pH below range","ph:high":"pH above range","t:high":"Temperature above range","t:low":"Temperature below range"}[k]||"Water reading out of range"}
 if(i.dev==="offline")return (i.role==="hub"?"Monitoring device silent":"Extra sensor silent")+(i.active?", last data "+fmtAge(Math.max(0,Core.now()-(i.start-30)))+" ago":"");
 if(i.dev==="battery")return "Hub battery low"+(i.pct!=null?" ("+i.pct+"%)":"");
 if(i.dev==="gps")return "Hub location changed";
 if(i.dev==="tamper")return "Tamper: "+(TK[i.k]?TK[i.k].l:"hub disturbed");
 if(i.dev==="sensorcheck")return "Check extra sensor "+i.u;
 return "Device issue"}
function recChip(i){return i.recovering?'<span class="chip s-recovering">'+ic("clock","s14")+'Recovering</span>':chip(recLevel(i))}
function recResp(r){var i=r.i,p=r.p,rev=Core.incRevOf(i),far=Core.incAckOf(i),w=i.kind==="water"||i.dev==="tamper"||i.dev==="gps";
 if(i.recovering)return "Recovering: confirming readings";
 var a=rev?"Reviewed by admin":(recLevel(i)==="watch"?"No action yet":i.dev==="offline"?"Check power and signal; technician: "+D.TECH[p.district]:(i.dev==="battery"||i.dev==="sensorcheck")?"Technician: "+D.TECH[p.district]:"Needs review");
 return a+(w?(far?" · farmer has seen it":" · farmer has not seen it yet"):"")}
function alertRow(r){var p=r.p,i=r.i;
 return '<tr data-arow="'+p.id+'" data-ainc="'+i.id+'" tabindex="0"><td><button class="pname" data-pond="'+p.id+'">'+p.id+'</button><div class="psub">'+esc(p.farmer)+' · '+esc(p.upazila+", "+p.district)+'</div></td>'+
 '<td class="c-al">'+esc(recIssue(r))+'<div class="psub">'+i.id+'</div></td><td>'+recChip(i)+'</td><td>'+esc(recResp(r))+'</td>'+
 '<td class="c-ak">'+kebab(p,Core.incNeedsReview(i)&&!i.recovering,i.id)+'</td></tr>'}
function alertCard(r){var p=r.p,i=r.i;
 return '<div class="acard" data-pond="'+p.id+'"><div class="ah"><div><button class="pname" data-pond="'+p.id+'">'+p.id+'</button><div class="psub">'+esc(p.farmer)+' · '+p.upazila+', '+p.district+'</div></div>'+kebab(p,Core.incNeedsReview(i)&&!i.recovering,i.id)+'</div>'+
 '<div class="af2"><div><span class="fl">Issue</span><span class="fv">'+esc(recIssue(r))+'</span></div><div><span class="fl">Severity</span><span class="fv">'+recChip(i)+'</span></div><div><span class="fl">Response</span><span class="fv">'+esc(recResp(r))+'</span></div></div></div>'}
function alertsTable(list,title){var al=list||activeAlerts(),pages=Math.max(1,Math.ceil(al.length/APER));AP.page=Math.min(Math.max(1,AP.page),pages);
 var from=(AP.page-1)*APER,vis=al.slice(from,from+APER),n=al.length;
 var empty='<tr><td colspan="5" class="emptyrow">No alerts need action right now.</td></tr>';
 var pager=n>APER?'<div class="pager"><span>Showing '+(from+1)+'–'+Math.min(from+APER,n)+' of '+n+' alerts</span><span class="sp"></span><button class="pbtn" data-apage="'+(AP.page-1)+'" data-fk="ap-prev"'+(AP.page<=1?" disabled":"")+'>Previous</button><span>Page '+AP.page+' of '+pages+'</span><button class="pbtn" data-apage="'+(AP.page+1)+'" data-fk="ap-next"'+(AP.page>=pages?" disabled":"")+'>Next</button></div>':"";
 return '<section class="alerts-sec" aria-labelledby="atTitle"><div class="tcard atbl"><div class="tc-h"><h2 id="atTitle">'+(title||"Open alerts")+'</h2><span class="muted">'+n+(n===1?" alert":" alerts")+'</span></div>'+
  '<div class="tw resp" data-keep="atw" tabindex="0" role="region" aria-label="Open alerts, scrollable table"><table role="grid" aria-label="Alerts, one row per incident. Select a row to open pond details."><thead><tr><th>Pond</th><th>Issue</th><th>Severity</th><th>Response</th><th><span class="sr">Actions</span></th></tr></thead><tbody>'+(n?vis.map(alertRow).join(""):empty)+'</tbody></table></div>'+
  '<div class="cardlist">'+(n?vis.map(alertCard).join(""):'<p class="muted" style="margin:var(--sp-2);text-align:center">No alerts need action right now.</p>')+'</div>'+pager+'</div></section>'}
function pilotCard(){var g=P.filter(function(p){return p.guard}),ar=g.filter(function(p){return p.guard.ar}),armed=ngArmed(),run=ar.filter(function(p){return p.state==="critical"}).length;
 return '<div class="card"><h2>Night guard &amp; auto aerator (pilot)</h2><div class="stat"><div><div class="muted small">Ponds with a night guard</div><div class="v">'+g.length+'</div></div><div><div class="muted small">Armed now</div><div class="v">'+(armed?g.length:0)+'</div></div><div><div class="muted small">With auto aerator</div><div class="v">'+ar.length+'</div></div><div><div class="muted small">Aerator running now</div><div class="v">'+run+'</div></div></div><p class="small muted" style="margin:var(--sp-3) 0">Only for ponds with a poisoning history. The guard arms after dark (about 18:00 to 06:00).</p><div class="acts"><button class="btn sm" data-prot="ng">Show night-guard ponds</button><button class="btn sm" data-prot="ar">Show auto-aerator ponds</button></div></div>'}
/* Pond status: one segmented bar (share of ponds per status) plus a list. Each row is a button that opens the Ponds table filtered to that status. */
function statusCard(c){var n=P.length,bar=ORDER.filter(function(s){return c[s]>0}).map(function(s){return '<i class="sg sk-'+s+'" style="flex-grow:'+c[s]+'"></i>'}).join("");
 return '<div class="sub-status"><div class="sbar" aria-hidden="true">'+bar+'</div><p class="small muted sbar-n">'+n+' ponds, by status</p><ul class="slist">'+ORDER.map(function(s){
  return '<li><button type="button" class="sk-'+s+'" data-go="ponds" data-state="'+s+'"><svg class="sw" viewBox="-9 -9 18 18" aria-hidden="true" focusable="false">'+shapeFor(s,5)+'</svg><span class="sn">'+ST[s].l+'</span> <b class="sc">'+c[s]+'</b> <span class="sr">ponds, </span> <span class="sp">'+Math.round(100*c[s]/n)+'%<span class="sr"> of ponds</span></span></button></li>'}).join("")+
  '</ul><p class="small muted" style="margin:var(--sp-3) 0 0">Water and device status are separate: a device issue does not mean the water is bad.</p></div>'}
/* Monitoring coverage, ranked by importance: silent hubs and ponds with gaps in their data first, then other device warnings, then overall coverage */
function coverageCard(cov,low){var f=function(k){return P.filter(function(p){return fresh(p.nodes[0].seen)===k}).length},
 it=[["t1","alert","Check first","Silent hubs (over 30 min)",f("silent")],["t1","alert","Check first","Ponds below 90% valid data",low],
  ["t2","eye","Then check","Tamper or GPS alerts",P.filter(function(p){return p.tamper}).length],["t2","eye","Then check","Stale hubs (21–30 min)",f("stale")],["t2","eye","Then check","Low batteries",P.filter(function(p){return p.nodes.some(function(n){return n.batt<20})}).length],
  ["t3","check","Overall","Valid data, last 24 h (average)",cov+"%"],["t3","check","Overall","Hubs online",P.filter(function(p){return !p.offline}).length+" / "+P.length]];
 return '<div class="card"><h2>Monitoring coverage</h2><ul class="covg">'+it.map(function(x){return '<li class="cv '+x[0]+'"><span class="cue">'+ic(x[1],"s14")+x[2]+'</span><span class="cl">'+x[3]+'</span><span class="cn">'+x[4]+'</span></li>'}).join("")+'</ul></div>'}
function viewOverview(){var k=kpiData(),c=k.c,cov=Math.round(P.reduce(function(a,p){return a+p.cov},0)/P.length),low=P.filter(function(p){return p.cov<90}).length;
 return head("Overview")+
 '<div class="kpi-row">'+kpis(true,true)+'</div>'+alertsTable()+
 '<div class="split"><div class="card pm"><h2>Pond status</h2><div class="pm-map">'+bdMap(null,true)+'</div>'+statusCard(c)+'</div><div class="stack">'+
 coverageCard(cov,low)+
 pilotCard()+
 '</div></div>'}
function filteredRows(){
 var rows=P.filter(function(p){var st=F.state==="all"||(F.state==="attention"?attnLevel(p)!==null:F.state==="normal"?p.water==="normal"&&!p.offline:p.state===F.state);
  var sp=F.species==="all"||p.stock.some(function(x){return x.sp===F.species&&x.role==="main"});
  var dv=F.dev==='all'||(F.dev==='tamper'?!!p.tamper:F.dev==='lowbat'?p.nodes.some(function(n){return n.batt<20}):fresh(p.nodes[0].seen)===F.dev),pr=F.prot==='all'||(F.prot==='ng'?!!p.guard:!!(p.guard&&p.guard.ar));
  return st&&sp&&dv&&pr&&(F.district==="all"||p.district===F.district)&&(!F.q||(p.id+" "+p.farmer+" "+p.upazila+" "+p.district+" "+p.mixName).toLowerCase().indexOf(F.q.toLowerCase())>=0)});
 var k=F.sort;rows.sort(function(a,b){
  if(k==="id")return a.idx-b.idx;
  if(k==="do"){var oa=a.offline,ob=b.offline;return oa!==ob?(oa?1:-1):a.r.do-b.r.do}
  if(k==="update")return a.nodes[0].seen-b.nodes[0].seen||a.idx-b.idx;
  if(k==="area")return b.acres-a.acres;
  return ORDER.indexOf(a.state)-ORDER.indexOf(b.state)||b.since-a.since||a.idx-b.idx});
 return rows}
function stView(p){var s=p.state;return s==="normal"?{c:"ok",l:"In range"}:(s==="watch"||s==="warning")?{c:"attn",l:"Needs attention"}:s==="critical"?{c:"crit",l:"Critical"}:s==="device"?{c:"maint",l:p.tamper?"Tamper alert":"Maintenance"}:{c:"unk",l:"Unknown"}}
function spill(p,icon){var v=stView(p);return '<span class="spill sp-'+v.c+'" title="'+BN[p.state]+'">'+(icon?ic("check","s16"):"")+v.l+'</span>'}
function tpill(p){var t=p.trend;if(!t)return '<span class="tpill t-none" title="Not enough readings">—</span>';var m={up:["tup","Rising","t-up"],flat:["tflat","Steady","t-flat"],down:["tdown","Falling","t-down"]}[t];
 return '<span class="tpill '+m[2]+'" title="Dissolved oxygen over the last 3 hours">'+ic(m[0],"s16")+m[1]+'<span class="sr"> (dissolved oxygen, last 3 hours)</span></span>'}
function wq(p){var v=p.inr,N=32,f=v==null?0:Math.round(v/100*N),cls=v==null?"off":v>=80?"ok":v>=50?"warn":"bad",b="";for(var i=0;i<N;i++)b+='<i class="'+(i<f?"f":"")+'"></i>';
 return '<div class="wq '+cls+'" title="'+(v==null?"No current readings":v+"% of readings in the last 24 h were inside the range for this pond")+'"><b>'+(v==null?"—":v+"%")+'</b><span class="sr">'+(v==null?" no current readings":" of readings inside the range, last 24 hours")+'</span><div class="tk" aria-hidden="true">'+b+'</div></div>'}
function nodePill(p){var tot=p.nodes.length,on=p.nOn;return '<span class="dpill'+(on<tot?" low":"")+'" title="'+on+' of '+tot+' nodes reporting ('+(p.state==="device"?(p.tamper?TK[p.tamper.k].l:"battery "+p.nodes[0].batt+"%"):"ok")+')">'+ic("radio","s16")+'<span aria-hidden="true">'+(on<tot?on+"/"+tot:tot)+'</span><span class="sr">'+on+' of '+tot+' nodes reporting</span></span>'}
function viewPonds(){
 var rows=filteredRows();
 var pages=Math.max(1,Math.ceil(rows.length/PER));
 if(F.jump){var ix=rows.map(function(p){return p.id}).indexOf(F.sel);if(ix>=0)F.page=Math.floor(ix/PER)+1;F.jump=false}
 F.page=Math.min(Math.max(1,F.page),pages);
 var from=(F.page-1)*PER,vis=rows.slice(from,from+PER);
 var opt=function(v,l,cur){return '<option value="'+v+'"'+(cur===v?" selected":"")+'>'+l+'</option>'};
 var spUsed={};P.forEach(function(p){p.stock.forEach(function(x){if(x.role==="main")spUsed[x.sp]=1})});
 var tb='<div class="toolbar"><div class="search">'+ic("search","s20")+'<input id="fq" type="search" placeholder="Search pond" aria-label="Search by pond name or district" value="'+esc(F.q)+'"></div>'+
  '<select id="fst" aria-label="Status">'+opt("all","Status",F.state)+opt("attention","Needs attention",F.state)+opt("critical","Critical",F.state)+opt("warning","Warning",F.state)+opt("watch","Watch",F.state)+opt("normal","In range",F.state)+opt("device","Device issue / tamper",F.state)+opt("offline","Unknown (offline)",F.state)+'</select>'+
  '<select id="fsp" aria-label="Species">'+opt("all","Species",F.species)+Object.keys(spUsed).map(function(k){return opt(k,S[k].en,F.species)}).join("")+'</select>'+
  '<select id="fd" aria-label="Area (district)">'+opt("all","Area",F.district)+Object.keys(D.DISTRICTS).map(function(d){return opt(d,d,F.district)}).join("")+'</select>'+
  '<button type="button" class="btn sm morebtn" data-morefilt aria-expanded="'+(F.more||F.dev!=="all"||F.prot!=="all")+'">More filters'+((F.dev!=="all"||F.prot!=="all")?' ·  on':'')+'</button>'+
  '<select id="fsort" aria-label="Sort by">'+opt("update","Sort by: Last Update",F.sort)+opt("state","Sort by: Status",F.sort)+opt("id","Sort by: Pond ID",F.sort)+opt("do","Sort by: Lowest DO",F.sort)+opt("area","Sort by: Size",F.sort)+'</select>'+((F.more||F.dev!=="all"||F.prot!=="all")?'<div class="morefilters">'+'<select id="fdv" aria-label="Device freshness">'+opt("all","Devices",F.dev)+opt("fresh","Fresh",F.dev)+opt("stale","Stale",F.dev)+opt("silent","Silent",F.dev)+opt("tamper","Tamper or GPS alert",F.dev)+opt("lowbat","Low battery",F.dev)+'</select>'+
  '<select id="fpr" aria-label="Night guard and auto aerator">'+opt("all","Protection",F.prot)+opt("ng","Night guard",F.prot)+opt("ar","Auto aerator",F.prot)+'</select>'+'</div>':'')+'</div>';
 var body;
 {
  var trs=vis.map(function(p,i){var sel=p.id===F.sel,fr=fresh(p.nodes[0].seen);
   return '<tr data-pond="'+p.id+'" class="'+(sel?"sel":"")+'"'+(sel?' aria-current="true"':"")+'><td class="c-n">'+pad2(from+i+1)+'</td>'+
   '<td><div class="pcell"><div><button class="pname" data-pond="'+p.id+'">'+p.id+'</button><div class="psub">'+esc(speciesLine(p))+'</div></div></div></td>'+
   '<td class="c-a"><div>'+ha(p)+' ha</div><div class="psub">'+p.district+'</div></td><td>'+spill(p)+'</td><td>'+wq(p)+'</td><td>'+tpill(p)+'</td><td>'+nodePill(p)+'</td>'+
   '<td class="c-u'+(fr!=="fresh"?" "+fr:"")+'">'+ago(p)+(fr!=="fresh"?'<div class="psub">'+(fr==="stale"?"Stale: one upload missed":"Silent: alert sent")+'</div>':"")+'</td><td class="c-k"><button class="rowbtn" data-pond="'+p.id+'" aria-label="Open details for '+p.id+'">'+ic("more")+'</button></td></tr>'}).join("");
  var cards=vis.map(function(p){return '<button class="pcard'+(p.id===F.sel?" sel":"")+'" data-pond="'+p.id+'"><div><b>'+p.id+'</b><div class="psub">'+esc(speciesLine(p))+' · '+ha(p)+' ha · '+p.district+'</div></div>'+spill(p)+'<div class="meta"><span>In range '+(p.inr==null?"—":p.inr+"%")+'</span>'+tpill(p)+nodePill(p)+'<span>'+ago(p)+(fresh(p.nodes[0].seen)!=="fresh"?" ("+fresh(p.nodes[0].seen)+")":"")+'</span></div></button>'}).join("");
  var pager='<div class="pager"><span>'+(rows.length?"Showing "+(from+1)+"–"+Math.min(from+PER,rows.length)+" of "+rows.length:"No ponds match")+' · <button class="linkbtn" data-clock>'+(minutes<8*60?"show afternoon":"show dawn (05:10)")+'</button></span><span class="sp"></span><button class="pbtn" data-page="'+(F.page-1)+'"'+(F.page<=1?" disabled":"")+'>Previous</button><span>Page '+F.page+' of '+pages+'</span><button class="pbtn" data-page="'+(F.page+1)+'"'+(F.page>=pages?" disabled":"")+'>Next</button></div>';
  var tip='<button type="button" class="tip" aria-label="About the readings in range column" aria-describedby="tipRange">'+ic("info","s16")+'<span class="tipbox" role="tooltip" id="tipRange">Share of this pond\'s readings in the last 24 h that were inside the range for its stocked species: oxygen above the warn level, pH 6.5–8.5, temperature in the species range. Missing readings are not counted. This is not a health score.</span></button>';
  body='<div class="tcard"><div class="tw resp" data-keep="tw" tabindex="0" role="region" aria-label="Ponds, scrollable table"><table><colgroup><col class="w-n"><col class="w-p"><col class="w-a"><col class="w-s"><col class="w-q"><col class="w-t"><col class="w-d"><col class="w-u"><col class="w-k"></colgroup><thead><tr><th class="c-n">#</th><th>Pond</th><th>Area</th><th>Status</th><th>Readings within range · 24h'+tip+'</th><th title="Direction of dissolved oxygen over the last 3 hours">Trend</th><th>Devices</th><th>Last Update</th><th><span class="sr">Actions</span></th></tr></thead><tbody>'+
   (trs||'<tr><td colspan="9" class="emptyrow">No ponds match these filters.</td></tr>')+'</tbody></table></div><div class="cardlist">'+cards+'</div>'+pager+'</div>'}
 return head("Ponds")+'<div class="kpi-row">'+kpis(true)+'</div>'+
  tb+body}
function selH(id,label,cur,items){return '<select id="'+id+'" aria-label="'+label+'">'+items.map(function(x){return '<option value="'+x[0]+'"'+(cur===x[0]?" selected":"")+'>'+esc(x[1])+'</option>'}).join("")+'</select>'}
function distOpts(first){return [["all",first||"All districts"]].concat(Object.keys(D.DISTRICTS).map(function(d){return [d,d]}))}
function spOpts(first){var u={};P.forEach(function(p){p.stock.forEach(function(x){if(x.role==="main")u[x.sp]=1})});return [["all",first||"All species"]].concat(Object.keys(u).map(function(k){return [k,S[k].en]}))}
function hasMain(p,k){return p.stock.some(function(x){return x.sp===k&&x.role==="main"})}
function histW(){var W=window.innerWidth;if(W<=767)return Math.max(260,W-24-32-2);var rail=$("#app").classList.contains("rail-open")?240:88,g=W>=1280?32:24;return Math.max(300,Math.min(1100,W-rail-2*g-2*24-2))}
/* ---------- History page (blueprint 7.1) ---------- */
var HF={pond:"all",district:"all",species:"all",param:"do",state:"all"},HP={page:1},HPER=12;
function hFiltered(){return P.filter(function(p){return (HF.pond==="all"||p.id===HF.pond)&&(HF.district==="all"||p.district===HF.district)&&(HF.species==="all"||hasMain(p,HF.species))&&(HF.state==="all"||p.state===HF.state)})}
function outCount(p,key,pts){if(key==="do")return pts.filter(function(q){return q.n&&q.min<p.warn}).length;if(key==="ph")return pts.filter(function(q){return q.n&&(q.min<6.5||q.max>8.5)}).length;return null}
function pgr(attr,st,n,per,what){var pages=Math.max(1,Math.ceil(n/per));st.page=Math.min(Math.max(1,st.page),pages);var from=st.page-1>=0?(st.page-1)*per:0,to=Math.min(from+per,n);
 return {from:from,to:to,html:n>per?'<div class="pager"><span>Showing '+(from+1)+'–'+to+' of '+n+' '+what+'</span><span class="sp"></span><button class="pbtn" data-'+attr+'="'+(st.page-1)+'" data-fk="'+attr+'-prev"'+(st.page<=1?" disabled":"")+'>Previous</button><span>Page '+st.page+' of '+pages+'</span><button class="pbtn" data-'+attr+'="'+(st.page+1)+'" data-fk="'+attr+'-next"'+(st.page>=pages?" disabled":"")+'>Next</button></div>':""}}
function viewHistory(){var ps=hFiltered(),ri=rinfo(RS.hr),key=HF.param,par=PAR[key],body;
 var pondOpts=[["all","All ponds"]].concat(P.map(function(p){return [p.id,p.id+" · "+p.farmer+" ("+p.district+")"]}));
 var ctl='<div class="card"><h2>Filters</h2><div class="toolbar hfilters">'+selH("hp","Pond",HF.pond,pondOpts)+selH("hd","District",HF.district,distOpts())+selH("hs","Species",HF.species,spOpts())+
  selH("hpar","Parameter",HF.param,[["do","DO (mg/L)"],["t","Temperature (°C)"],["ph","pH"],["ec","EC (µS/cm)"]])+
  selH("hst","Current status",HF.state,[["all","All statuses"],["normal","Within range"],["watch","Watch"],["warning","Warning"],["critical","Critical"],["device","Device issue / tamper"],["offline","Offline / silent"]])+'</div>'+
  rangeCtl("hr",RS.hr)+
  '<p class="small muted" style="margin:var(--sp-3) 0 0">Each hub reads its probes every 5 min (every 1 min while oxygen is falling toward the alarm level), uploads every 15 min, and sends at once if an alarm level is crossed. If the network is down it keeps 7 days of readings. All history is kept in the cloud: full readings for 1 year, daily summaries after that. Long ranges show daily averages with a min–max band, so one bad dawn is not hidden. The status filter uses each pond\'s current status.</p></div>';
 if(!ps.length)body='<div class="card" style="margin-top:var(--sp-4)"><p class="muted" style="margin:0">No ponds match these filters.</p></div>';
 else{var lists=ps.map(function(p){return buildPts(p,key,ri)}),pts=mergePts(lists),one=ps.length===1,
   o={key:key,par:par,w:histW(),h:230,warn:one&&key==="do"?ps[0].warn:null,bk:ri.bk,ri:ri,band:true};
  var ttl=one?ps[0].id+" · "+speciesLine(ps[0]):ps.length+" ponds (average of the ponds; band = lowest to highest reading)";
  o.alt=par.full+" history, "+ttl+", "+ri.label+". A text summary and a data table follow the chart.";
  var rows=ps.map(function(p,i){var L=lists[i],q=L.filter(function(x){return x.n}),s=0,c=0,mn=1e9,mx=-1e9;q.forEach(function(x){s+=x.avg*x.n;c+=x.n;if(x.min<mn)mn=x.min;if(x.max>mx)mx=x.max});return {p:p,n:c,avg:c?s/c:null,mn:mn,mx:mx,out:outCount(p,key,L)}});
  rows.sort(function(a,b){return key==="do"?(a.n?a.mn:99)-(b.n?b.mn:99):a.p.idx-b.p.idx});
  var pg=pgr("hpage",HP,rows.length,HPER,"ponds"),oh=key==="do"?"Periods below warn level":key==="ph"?"Periods outside 6.5–8.5":null;
  body='<div class="card chart-card" style="margin-top:var(--sp-4)"><h2>'+esc(par.full)+(par.u?' ('+par.u+')':'')+'</h2><div class="muted small" style="margin:0 0 var(--sp-2)">'+esc(ttl)+'</div>'+chartH(pts,o)+'<p class="chsum">'+esc(sumTxt(pts,o))+'</p>'+tblBtn("hr")+(TBL.hr?tblHtml(pts,o,"hr"):"")+'<div class="chnote">Simulated demo data. Hatched = no data.</div></div>'+
   '<div class="tcard" style="margin-top:var(--sp-4)"><div class="tc-h"><h2>Ponds in this view</h2><span class="muted">'+rows.length+(key==="do"?" · lowest reading first":"")+'</span></div><div class="tw simple" data-keep="hw" tabindex="0" role="region" aria-label="Ponds in the history view, scrollable table"><table><thead><tr><th>Pond</th><th>District</th><th>Status</th><th class="num">Lowest</th><th class="num">Average</th><th class="num">Highest</th>'+(oh?'<th class="num">'+oh+'</th>':"")+'</tr></thead><tbody>'+
   rows.slice(pg.from,pg.to).map(function(r){var p=r.p;return '<tr><td><button class="pname" data-pond="'+p.id+'">'+p.id+'</button><div class="psub">'+esc(speciesLine(p))+'</div></td><td>'+p.district+'</td><td>'+chip(p.state)+'</td>'+
    (r.n?'<td class="num">'+fv(key,r.mn)+'</td><td class="num">'+fv(key,r.avg)+'</td><td class="num">'+fv(key,r.mx)+'</td>'+(oh?'<td class="num">'+r.out+' of '+lists[0].length+' '+pUnit(ri.bk)+'</td>':""):'<td class="num muted" colspan="'+(oh?4:3)+'">No data</td>')+'</tr>'}).join("")+'</tbody></table></div>'+pg.html+'</div>'}
 return head("History")+ctl+body}
/* ---------- Alerts (level, type, comment, actions) ---------- */
var AF={type:"all",level:"all",district:"all",species:"all"};
var ATYPES=[["all","All types"],["water","Water (oxygen, pH)"],["tamper","Tamper"],["gps","GPS moved"],["silent","Device silent"],["sensor","Sensor check"],["battery","Hub battery"],["guard","Night guard (history)"],["aerator","Auto aerator (history)"]];
var HTYPE={water:{l:"Water",i:"bubbles"},device:{l:"Hub battery",i:"battlow"},tamper:{l:"Tamper",i:"shield"},silent:{l:"Hub silent",i:"cloudoff"},guard:{l:"Night guard",i:"moon"},aerator:{l:"Auto aerator",i:"fan"}};
function afActive(){return activeAlerts().filter(function(r){var p=r.p;return (AF.type==="all"||recType(r.i)===AF.type)&&(AF.level==="all"||recLevel(r.i)===AF.level)&&(AF.district==="all"||p.district===AF.district)&&(AF.species==="all"||hasMain(p,AF.species))})}
function pById(id){return P.filter(function(x){return x.id===id})[0]}
function histWhen(h){return h.d===0?"Today "+h.t:h.d===-1?"Yesterday "+h.t:(h.d<-365?fmtDY(h.d):fmtD(h.d))+" "+h.t}
function afHist(ri){return D.HISTORY.filter(function(h){var p=pById(h.pond),t=h.d*1440+(+h.t.slice(0,2))*60+(+h.t.slice(3)),k=h.type==="device"?"battery":h.type;
 return t>=ri.a&&t<=ri.b&&(AF.type==="all"||k===AF.type)&&(AF.level==="all"||h.lvl===AF.level)&&(!p||(AF.district==="all"||p.district===AF.district)&&(AF.species==="all"||hasMain(p,AF.species)))})}
function viewAlerts(){var al=afActive(),total=activeAlerts().length,ri=rinfo(RS.ah),hist=afHist(ri);
 var tb='<div class="toolbar">'+selH("aft","Alert type",AF.type,ATYPES)+selH("afl","Alert level",AF.level,[["all","All levels"],["critical","Critical"],["warning","Warning"],["watch","Watch"],["device","Device issue / tamper"],["offline","Offline / silent"]])+selH("afd","District",AF.district,distOpts())+selH("afs","Species",AF.species,spOpts())+'</div>';
 return head("Alerts",null,null,tipT("tipAlerts","About alerts","Alerts need two out-of-range readings 10–30 min apart. Offline or silent sensors show a grey “Offline” status and pause water alerts until checked. Non-chemical steps first: aerate, cut feed, partial water change. Tamper alerts (hub moved, opened, removed or power cut) go out by SMS and voice call. A hub that misses two uploads in a row (about 30 min) is reported as silent. Device alerts are blue or grey and never mean the water is bad."))+
 tb+alertsTable(al,'Active ('+al.length+(al.length!==total?' of '+total:'')+')')+
 '<h2 style="margin-top:var(--sp-8)">History ('+hist.length+')</h2>'+rangeCtl("ah",RS.ah)+'<div class="tw simple" data-keep="ahw" tabindex="0" role="region" aria-label="Alert history, scrollable table"><table><thead><tr><th>When</th><th>Pond</th><th>Level</th><th>Type</th><th>What</th><th>Outcome</th></tr></thead><tbody>'+
  (hist.length?hist.map(function(h){var t=HTYPE[h.type];return '<tr><td>'+histWhen(h)+'</td><td>'+h.pond+'</td><td>'+chip(h.lvl)+'</td><td><span class="atype">'+ic(t.i,"s14")+t.l+'</span></td><td>'+h.what+'</td><td>'+h.res+'</td></tr>'}).join(""):'<tr><td colspan="6" class="emptyrow">No alerts in this period for these filters.</td></tr>')+'</tbody></table></div>'}
/* ---------- Devices: freshness, sampling, tamper ---------- */
var DF={fresh:"all",district:"all",page:1},DPER=12;
function nodeRows(){var rows=[];P.forEach(function(p){p.nodes.forEach(function(n){var seen=nodeSeen(p,n);rows.push({p:p,n:n,seen:seen,fr:fresh(seen),low:n.batt<20})})});return rows}
function dfMatch(r,k){return k==="all"||(k==="tamper"?!!r.p.tamper&&r.n.role==="hub":k==="lowbat"?r.low:r.fr===k)}
function viewDevices(){var due=P.map(function(p){return {p:p,clean:(p.idx*3)%9-1,cal:(p.idx*5)%25}}).filter(function(x){return x.clean<=2||x.p.state==="device"||x.p.offline}).slice(0,14);
 var all=nodeRows(),cnt=function(k){return all.filter(function(r){return dfMatch(r,k)}).length},nodes=all.filter(function(r){return dfMatch(r,DF.fresh)&&(DF.district==="all"||r.p.district===DF.district)});
 var sev=function(r){return (r.p.tamper&&r.n.role==="hub"?0:r.fr==="silent"?1:r.fr==="stale"?2:r.low?3:4)};
 nodes.sort(function(a,b){return sev(a)-sev(b)||b.seen-a.seen||a.p.idx-b.p.idx});
 var pg=pgr("dpage",DF,nodes.length,DPER,"nodes");
 var pill=function(k,chipHtml,n){return '<button data-df="'+k+'" aria-pressed="'+(DF.fresh===k)+'">'+chipHtml+'<b>'+n+'</b><span class="sr"> nodes</span></button>'};
 var summary='<div class="dist" role="group" aria-label="Filter nodes by freshness">'+pill("fresh",fchip("fresh"),cnt("fresh"))+pill("stale",fchip("stale"),cnt("stale"))+pill("silent",fchip("silent"),cnt("silent"))+
  pill("tamper",'<span class="chip s-device">'+ic("shield","s14")+'Fault: moved or opened</span>',cnt("tamper"))+pill("lowbat",'<span class="chip s-device">'+ic("battlow","s14")+'Maintenance: low battery</span>',cnt("lowbat"))+'</div>';
 var trs=nodes.slice(pg.from,pg.to).map(function(r){var p=r.p,n=r.n,hub=n.role==="hub",note;
  if(hub&&p.tamper)note=esc(tamperLine(p));
  else if(r.fr==="silent")note=hub?"Technician: "+D.TECH[p.district]+". If still powered, the hub keeps up to 7 days of readings and resends them.":"Reaches the cloud through the hub, which is silent.";
  else if(r.fr==="stale")note="One upload missed. A second miss (about 30 min) raises the silent-hub alert.";
  else if(r.low)note="Battery below 20%: replacement on the next visit.";else note="";
  var smp=hub?(p.offline?"Last known: every 5 min":sampling(p).l+" · uploads every 15 min"):"Every 5 min, passed to the hub (ESP-NOW)";
  return '<tr data-pond="'+p.id+'"><td class="id">'+n.id+'<div class="psub">'+n.role+'</div></td><td><button class="pname" data-pond="'+p.id+'">'+p.id+'</button><div class="psub">'+p.district+'</div></td><td class="lu"><span class="lu-in">'+fchip(r.fr)+'<span class="psub">'+fmtAge(r.seen)+' ago</span></span></td><td>'+smp+'</td><td><div class="bar-meter '+(r.low?"low":"")+'"><b style="width:'+n.batt+'%"></b></div> '+n.batt+'%</td><td class="nn">'+note+'</td></tr>'}).join("");
 return head("Devices &amp; field work")+
 '<div class="card" style="margin-bottom:var(--sp-4)"><h2>Device freshness</h2><p class="small muted" style="margin:0 0 var(--sp-3)">Each hub samples every 5 min (every 1 min while oxygen is falling), uploads every 15 min and sends at once if an alarm level is crossed. <b>Fresh</b>: seen within 20 min. <b>Stale</b>: 21–30 min, one upload missed. <b>Silent</b>: over 30 min, two uploads missed: the owner and technician are alerted, shown in grey. Tamper alerts (moved, opened, removed, power cut) go out by SMS and voice call before the hub goes quiet.</p>'+summary+'</div>'+
 '<div class="toolbar">'+selH("dfd","District",DF.district,distOpts())+(DF.fresh!=="all"||DF.district!=="all"?'<button class="tbtn" data-dfreset="1">Clear filters</button>':"")+'</div>'+
 '<div class="tcard" style="margin-bottom:var(--sp-6)"><div class="tc-h"><h2>Nodes</h2><span class="muted">'+nodes.length+' of '+all.length+' · alerts first</span></div><div class="tw simple" data-keep="dfw" tabindex="0" role="region" aria-label="Device freshness by node, scrollable table"><table><thead><tr><th>Node</th><th>Pond</th><th class="lu">Last update</th><th>Sampling</th><th>Battery</th><th>Notes</th></tr></thead><tbody>'+(trs||'<tr><td colspan="6" class="emptyrow">No nodes match these filters.</td></tr>')+'</tbody></table></div>'+pg.html+'</div>'+
 '<div class="split"><div class="card flat"><div style="padding:var(--sp-4) var(--sp-4) 0"><h2>Field work due</h2></div><div class="tw simple" style="border:0;border-radius:var(--r0)" tabindex="0" role="region" aria-label="Field work due, scrollable table"><table><thead><tr><th>Pond</th><th>District</th><th>Task</th><th>Technician</th></tr></thead><tbody>'+
 due.map(function(x){var p=x.p,t=p.offline?"Check power / SIM signal":p.state==="device"?(p.tamper?"Inspect hub ("+TK[p.tamper.k].l+")":"Replace battery"):"Clean probe in "+Math.max(0,x.clean)+" days";return '<tr data-pond="'+p.id+'"><td><b>'+p.id+'</b></td><td>'+p.district+'</td><td>'+t+'</td><td>'+D.TECH[p.district]+'</td></tr>'}).join("")+'</tbody></table></div></div>'+
 '<div class="card flat"><div style="padding:var(--sp-4) var(--sp-4) 0"><h2>Lowest batteries</h2></div><div class="tw simple" style="border:0;border-radius:var(--r0)" tabindex="0" role="region" aria-label="Lowest batteries, scrollable table"><table><thead><tr><th>Node</th><th>Pond</th><th>Role</th><th>Battery</th><th>Last seen</th></tr></thead><tbody>'+
 all.slice().sort(function(a,b){return a.n.batt-b.n.batt}).slice(0,12).map(function(x){return '<tr data-pond="'+x.p.id+'"><td class="id">'+x.n.id+'</td><td>'+x.p.id+'</td><td>'+x.n.role+'</td><td><div class="bar-meter '+(x.n.batt<20?"low":"")+'"><b style="width:'+x.n.batt+'%"></b></div> '+x.n.batt+'%</td><td>'+(x.seen>30?'<span class="val-warn">'+fmtAge(x.seen)+'</span>':fmtAge(x.seen))+'</td></tr>'}).join("")+'</tbody></table></div></div></div>'}
var C={scope:"pond",district:"Mymensingh",pond:"PD-105",type:"Advice",text:""};
function recipients(){return C.scope==="all"?P:C.scope==="district"?P.filter(function(p){return p.district===C.district}):P.filter(function(p){return p.id===C.pond})}
var MF={type:"all",district:"all"};
function ckey(){return recipients().length+'|'+C.text+'|'+C.scope+C.pond+C.district+C.type}
function viewMessages(){var rc=recipients(),msgs=D.MESSAGES.filter(function(m){return (MF.type==="all"||m.t===MF.type)&&(MF.district==="all"||m.scope.indexOf(MF.district)>=0||m.scope.indexOf("All 50")===0)});
 return head("Messages")+
 '<div class="split"><div class="card"><h2>Compose</h2><label for="cs" style="margin-top:0">Recipients</label><div class="toolbar" style="margin:0"><select id="cs"><option value="pond"'+(C.scope==="pond"?" selected":"")+'>One pond</option><option value="district"'+(C.scope==="district"?" selected":"")+'>A district</option><option value="all"'+(C.scope==="all"?" selected":"")+'>All 50 ponds</option></select>'+
 (C.scope==="pond"?'<select id="cp" aria-label="Pond">'+P.map(function(p){return '<option value="'+p.id+'"'+(C.pond===p.id?" selected":"")+'>'+p.id+' · '+esc(p.farmer)+'</option>'}).join("")+'</select>':"")+
 (C.scope==="district"?'<select id="cd" aria-label="District">'+Object.keys(D.DISTRICTS).map(function(d){return '<option'+(C.district===d?" selected":"")+'>'+d+'</option>'}).join("")+'</select>':"")+'</div>'+
 '<label>Type</label><div class="seg" id="ct">'+["Advice","Warning","Device visit","General"].map(function(t){return '<button data-t="'+t+'" class="'+(C.type===t?"on":"")+'">'+t+'</button>'}).join("")+'</div>'+
 '<label for="cx">Message (Bangla)</label><textarea id="cx" placeholder="বার্তা লিখুন…" lang="bn">'+esc(C.text)+'</textarea>'+
 '<div class="small muted" style="margin-top:var(--sp-2)">'+'<b>'+rc.length+' pond'+(rc.length===1?"":"s")+'</b> will receive this in the FinSight app. SMS'+(C.type==="Warning"?" and voice calls are":" is")+' not connected yet.</div>'+
 '<label>SMS preview</label><div class="sms">[Message from Admin] '+(esc(C.text)||"…")+'</div>'+
 '<div style="margin-top:var(--sp-4);display:flex;gap:var(--sp-3);align-items:center;flex-wrap:wrap">'+((C.confirm&&C.ck===ckey())?'<span class="small"><b>Send to '+rc.length+' pond'+(rc.length===1?"":"s")+'?</b></span><button class="btn btn-primary" id="send">Yes, send</button><button class="btn" id="sendCancel">Cancel</button>':'<button class="btn btn-primary" id="send">Send to '+rc.length+' pond'+(rc.length===1?"":"s")+'</button>')+' <span class="muted small">Chemical / treatment advice must be approved by a fisheries officer.</span></div></div>'+
 '<div class="card"><h2>Sent</h2><div class="toolbar">'+selH("mft","Message type",MF.type,[["all","All types"],["Advice","Advice"],["Warning","Warning"],["Device visit","Device visit"],["General","General"]])+selH("mfd","District",MF.district,distOpts())+'</div>'+(msgs.length?"":'<p class="muted">No messages match these filters.</p>')+msgs.map(function(m){return '<div class="sentrow"><div><span class="tag main">'+m.t+'</span> <b>'+m.scope+'</b> <span class="muted small">· '+m.when+' · '+m.who+'</span></div><div lang="bn" style="margin:var(--sp-1) 0">'+esc(m.text)+'</div><div class="muted small">SMS '+m.sms+' · In-app '+m.inapp+(m.voice!=="—"?" · Voice "+m.voice:"")+(m.reply?' · Reply: <i lang="bn">'+esc(m.reply)+'</i>':"")+'</div></div>'}).join("")+'</div></div>'}
/* species tables: every cell stays on one line (>=1024 px); long text sits in a keyboard-operable popover button; stacked cards on phones */
function tipT(id,label,text){return '<button type="button" class="tip ttip" aria-label="'+esc(label)+'" aria-describedby="'+id+'">'+ic("info","s16")+'<span class="tipbox" role="tooltip" id="'+id+'">'+esc(text)+'</span></button>'}
/* fixed-position tooltip: shifts/flips so it never clips at the viewport edge */
function placeTip(tp){var b=tp&&tp.classList.contains("ttip")&&tp.querySelector(".tipbox");if(!b)return;var r=tp.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=window.innerHeight,g=16,w=b.offsetWidth,h=b.offsetHeight,l=Math.max(g,Math.min(r.left,vw-w-g)),t=r.bottom+4;if(t+h>vh-g&&r.top-h-4>=g)t=r.top-h-4;b.style.left=l+"px";b.style.top=t+"px"}
function hideTips(){$$(".tip.ttip.show").forEach(function(x){x.classList.remove("show");x.classList.add("dismissed")})}
window.addEventListener("scroll",hideTips,true);
function tipN(id,label,text){return '<button type="button" class="tip" aria-label="'+esc(label)+'" aria-describedby="'+id+'">'+ic("info","s16")+'<span class="tipbox end" role="tooltip" id="'+id+'">'+esc(text)+'</span></button>'}
function splitPar(v){var m=/^(.*?)\s*\((.*)\)$/.exec(v);return m?[m[1],m[2]]:[v,""]}
function longCell(v,id,label,max){return v.length>max?'<span class="lt">Details</span>'+tipN(id,label,v):esc(v)}
function viewSpecies(){var sk=Object.keys(S);
 var lib='<h2>Species library</h2><div class="tw simple nw stack" tabindex="0" role="region" aria-label="Species library, scrollable table"><table><thead><tr><th>Species</th><th>Group</th><th>Air-breather</th><th class="num">DO warn</th><th class="num">DO critical</th><th>Temp °C</th><th>pH</th><th>Note</th><th>Review</th></tr></thead><tbody>'+sk.map(function(k){var s=S[k],n=s.note||"";
  return '<tr><td data-l="Species"><b>'+s.en+'</b> <span lang="bn" class="muted">'+s.bn+'</span></td><td data-l="Group">'+s.group+'</td><td data-l="Air-breather">'+s.air+'</td><td class="num" data-l="DO warn">'+s.warn+'</td><td class="num" data-l="DO critical">'+s.crit+'</td><td data-l="Temp °C">'+s.t+'</td><td data-l="pH">'+s.ph+'</td><td data-l="Note">'+(n?(n.length>18?'<span class="lt">Note</span>'+tipN("sn-"+k,"Note about "+s.en,n):esc(n)):'<span class="muted" aria-label="No note">–</span>')+'</td><td data-l="Review"><span class="tag pend">pending</span></td></tr>'}).join("")+'</tbody></table></div>';
 var gi=0,doc='<div class="tw simple nw stack" tabindex="0" role="region" aria-label="Comparison with the research notes, scrollable table"><table><thead><tr><th>Group / species</th><th>DO good</th><th>DO stress</th><th>Temp °C</th><th>Min °C</th><th>pH</th><th>TAN limit</th><th>TAN best</th><th class="num">Warn</th><th class="num">Critical</th></tr></thead><tbody>'+D.DOC.map(function(x){gi++;
  var g=splitPar(x.doGood),tm=splitPar(x.t),tn=splitPar(x.tan),dash='<span class="muted" aria-label="Not given">–</span>';
  var tmin=tm[1]?tm[1].replace(/^min\s*/,""):"",tb=tn[1]?tn[1].replace(/^best\s*/,""):"";
  var row='<tr class="grp"><td data-l="Group"><b>'+x.g+'</b></td><td data-l="DO good">'+esc(g[0])+(g[1]?tipN("dg-"+gi,"More about DO good for "+x.g,"("+g[1]+")"):"")+'</td><td data-l="DO stress">'+longCell(x.doStress,"ds-"+gi,"DO stress for "+x.g,16)+'</td><td data-l="Temp °C">'+esc(tm[0])+'</td><td data-l="Min °C">'+(tmin?esc(tmin):dash)+'</td><td data-l="pH">'+esc(x.ph)+'</td><td data-l="TAN limit">'+esc(tn[0])+'</td><td data-l="TAN best">'+(tb?esc(tb):dash)+'</td><td class="num" data-l="Warn"></td><td class="num" data-l="Critical"></td></tr>';
  return row+x.sp.map(function(k){var s=S[k];return '<tr class="spr"><td data-l="Species" class="sp1">'+s.en+'</td><td class="e" colspan="7"></td><td class="num" data-l="Warn">'+s.warn+'</td><td class="num" data-l="Critical">'+s.crit+'</td></tr>'}).join("")}).join("")+'</tbody></table></div>';
 var mix='<div class="tw simple nw stack" tabindex="0" role="region" aria-label="Mix templates, scrollable table"><table><thead><tr><th>Template</th><th>Main species</th><th>Sets alarm level</th><th>DO warn / critical</th><th class="num">Ponds</th></tr></thead><tbody>'+D.MIXES.map(function(m){var names=m.main.map(function(x){return S[x].en}),full=names.join(", ")+(m.minor?" (+ minor: "+m.minor.map(function(x){return S[x].en}).join(", ")+")":"");
  return '<tr><td data-l="Template"><b>'+m.name+'</b></td><td data-l="Main species">'+(full.length>34?'<span class="lt">'+names.length+' species'+(m.minor?" + minor":"")+'</span>'+tipN("mx-"+m.id,"Species in "+m.name,full):esc(full))+'</td><td data-l="Sets alarm level">'+m.sets+'</td><td data-l="DO warn / critical">'+m.warn+' / '+m.crit+' mg/L</td><td class="num" data-l="Ponds">'+P.filter(function(p){return p.mix===m.id}).length+'</td></tr>'}).join("")+'</tbody></table></div>';
 return head("Species &amp; thresholds")+lib+
 '<h2 style="margin-top:var(--sp-8)">Compared with the research notes (26 Nov)</h2>'+banner("<b>Decided 26 Nov:</b> carps, tilapia and pangas now use the research-note levels (critical 2 mg/L; pangas warn 5, tilapia warn 4). Species not covered by the notes keep the blueprint values. All still pending expert review.")+doc+
 '<h2 style="margin-top:var(--sp-8)">Mix templates</h2>'+mix}
/* ---------- pond detail (right-side drawer at every width) ---------- */
function pondMap(p){var dots=p.nodes.map(function(n,i){var s=i===0?p.state:(p.state==="critical"&&i===1?"warning":p.offline?"offline":"normal");
  return '<g><circle cx="'+(40+n.x*240)+'" cy="'+(30+n.y*130)+'" r="'+(n.role==="hub"?14:10)+'" fill="'+ST[s].c+'" stroke="var(--surface)" stroke-width="2"/><text class="pm-t" x="'+(40+n.x*240)+'" y="'+(34+n.y*130)+'" text-anchor="middle">'+(n.role==="hub"?"H":"S")+'</text><text x="'+(40+n.x*240)+'" y="'+(30+n.y*130+28)+'" text-anchor="middle">'+ST[s].l+'</text></g>'}).join("");
 return '<svg class="pondmap" data-vbw="320" viewBox="0 0 320 190" role="img" aria-label="Pond map with node status"><path d="M30,95 C20,40 90,12 170,20 C250,14 305,50 298,100 C300,155 230,178 160,172 C90,178 36,150 30,95Z" fill="var(--tinted)" stroke="var(--line-strong)" stroke-width="1.5"/>'+dots+'</svg>'}
function freshCard(p){var n=p.nodes[0],k=fresh(n.seen),sm=sampling(p);
 return '<div class="card"><h3>Data &amp; sampling</h3><dl class="dlist"><dt>Last update</dt><dd>'+fchip(k)+' <span class="muted">'+fmtAge(n.seen)+' ago</span></dd><dt>Sampling</dt><dd>'+esc(sm.l)+'</dd><dt>Upload</dt><dd>Every 15 min; at once if an alarm level is crossed</dd><dt>Buffer</dt><dd>7 days of readings are kept on the hub if the network is down</dd></dl><p class="small muted" style="margin:var(--sp-3) 0 0">'+esc(bufNote(p))+'</p></div>'}
function tamperCard(p){var t=p.tamper;if(!t)return "";var x=TK[t.k],gps=t.k==="gps";
 return '<div class="card sline s-device" role="group" aria-label="'+(gps?"Hub location alert":"Hub tamper alert")+'">'+ic(gps?"pin":"shield","s20")+'<div><b>'+(gps?"Hub location changed (optional GPS).":"Tamper alert: "+x.l+".")+'</b> <span>'+esc(tamperLine(p))+'.</span><div class="muted small" style="margin-top:var(--sp-1)">'+(gps?"GPS shows the last known location. It is a hint only: the signal is weak under metal or in a bag.":"Recorded with a timestamp"+(p.offline?", then the hub went silent":"")+". Technician for "+p.district+": "+D.TECH[p.district]+".")+' Sensors cannot tell who did it. A hub that is smashed instantly may go silent before it can send this message: the silent-hub alert follows after about 30 min at the latest.</div>'+
  '<div class="acts" style="margin-top:var(--sp-3)"><button class="btn sm" data-msg="'+p.id+'" aria-label="Message owner of '+p.id+'">Message owner</button><button class="btn sm" data-toast="Technician for '+esc(p.district)+': '+esc(D.TECH[p.district])+'">Technician contact</button></div></div></div>'}
function ngArmed(){var h=nowM()/60;return h>=18||h<6}
function guardCard(p){var g=p.guard;if(!g)return "";var armed=ngArmed(),run=g.ar&&p.state==="critical",ngl=g.ngLast,arl=g.arLast;
 return '<div class="card"><h3>'+ic("moon","s16")+' Night guard'+(g.ar?' &amp; automatic aerator':'')+'</h3><div class="muted small" style="margin:0 0 var(--sp-3)">Pilot module for ponds with a poisoning history ('+esc(g.hist)+'). Not part of the standard hub.</div>'+
 '<dl class="dlist"><dt>Night guard</dt><dd><span class="chip '+(armed?"s-normal":"s-offline")+'">'+ic(armed?"moon":"sun","s14")+(armed?"Armed":"Standby")+'</span> '+(armed?"since 18:00. Siren and light on the bank, SMS and voice call if someone walks up.":"Arms itself after dark (about 18:00 to 06:00).")+'</dd>'+
 '<dt>Last triggered</dt><dd>'+histWhen({d:ngl.d,t:ngl.t})+': siren and light on, event saved with a timestamp.</dd>'+
 (g.ar?'<dt>Auto aerator</dt><dd><span class="chip '+(run?"s-critical":"s-normal")+'">'+ic("fan","s14")+(run?"Running":"Standby")+'</span> '+(run?"Started automatically at "+hh(minutes-p.since)+" when oxygen fell below this pond's critical level ("+p.crit+" mg/L). It runs for a set time (2 h), then reports by SMS.":"Starts by itself if oxygen falls below this pond's critical level ("+p.crit+" mg/L) or falls fast, runs for a set time (2 h), then reports by SMS.")+'</dd>'+
 '<dt>Last started</dt><dd>'+histWhen({d:arl.d,t:arl.t})+' at DO '+arl.doAt+' mg/L, ran '+(arl.mins/60)+' h.</dd>':'<dt>Auto aerator</dt><dd>Not fitted. This pond has the night guard only.</dd>')+'</dl>'+
 '<div class="acts" style="margin-top:var(--sp-3)"><button class="btn sm" data-toast="Night guard paused for 2 hours">I\'m at the pond</button>'+(run?'<button class="btn sm" data-toast="Switch-off request recorded. The monitoring device has not confirmed it.">Switch aerator off</button>':"")+'</div>'+
 '<p class="small muted" style="margin:var(--sp-3) 0 0">Limits: water sensors see poison only after it is in the water and cannot tell who did it. The night guard acts before that. Expect false alarms (dogs, cattle, family) and a few weeks of tuning per site. The aerator helps with low oxygen; it does not neutralise poison. A manual override switch stays on site.</p></div>'}
function todoCard(p){if(p.state==="normal")return "";var a=alertType(p),ex=alertExtras(p),bn=todoOf(a.x,p,"bn"),nt=adminNote(p);
 return '<div class="card todo-card"><h3>What to do now</h3><p class="todo-t">'+esc(todoOf(a.x,p))+'</p>'+(bn?'<p class="todo-bn" lang="bn">'+esc(bn)+'</p>':"")+
  (ex.length?'<h4 class="todo-h">Also on this pond</h4><ul class="todo-l">'+ex.map(function(e){return '<li><b>'+esc(e.l)+'</b>: '+esc(todoOf(e.x,p))+'</li>'}).join("")+'</ul>':"")+
  (nt?'<p class="todo-a">Admin note, '+esc(nt.when)+'<span lang="bn">'+esc(nt.text)+'</span></p>':"")+
  '<p class="small todo-st">'+esc(alertStatus(p))+'</p><div class="acts"><button class="btn sm" data-msg="'+p.id+'" aria-label="Message owner of '+p.id+'">Message owner</button></div>'+
  '<p class="small muted todo-n">'+esc(alertCtx(p))+'. Wording is a draft pending review by BFRI / fisheries officers. Information only; nothing is changed automatically.</p></div>'}
function detailBody(p){
 var r=p.r,off=p.offline,par=PAR[F.param]||PAR.do;
 function m(key,l,v,u,flag,cls,rng){return '<button class="metric" data-param="'+key+'" aria-pressed="'+(F.param===key)+'"><span class="ml">'+l+'</span><span class="mr"><b class="mv">'+(off?"—":v)+'</b>'+(u?'<span class="mu">'+u+'</span>':"")+'</span><span class="mf'+(!off&&flag?" "+(cls||""):"")+'">'+(!off&&flag?flag:"")+'</span><span class="mg">'+(rng||"")+'</span><span class="sr">'+(off?", no current reading":"")+' ('+PAR[key].full+', show trend)</span></button>'}
 var dof=r.do<p.crit?["Critical","bad"]:r.do<p.warn?["Below warn level","warnv"]:r.do-p.warn<.6?["Close to warn level","warnv"]:["",""],phf=phOK(r.ph)?["",""]:["pH out of range","warnv"];
 var mets='<div class="metrics">'+m("do","DO",r.do,"mg/L",dof[0],dof[1],"Warn below "+p.warn)+m("ph","pH",r.ph,"",phf[0],phf[1],"Range 6.5–8.5")+m("t","Temp",r.t,"°C")+m("tds","TDS ≈",r.tds,"mg/L")+'</div>';
 var ri=rinfo(RS.dr),pts=buildPts(p,F.param,ri),o={key:F.param,par:par,w:chartW(),h:170,warn:F.param==="do"?p.warn:null,bk:ri.bk,ri:ri,band:true};
 o.alt=par.full+", "+ri.label+". A text summary and a data table follow the chart.";
 var qn=pts.filter(function(x){return x.n}),d=qn.length>1?r1(qn[qn.length-1].avg-qn[0].avg):null,dir=d==null?"":d>0.049?"upr":d<-0.049?"downr":"tflat",cc=d==null?"":d<-0.049?" neg":"";
 var chartCard='<div class="card chart-card"><div class="hd"><h3>Water Quality Trend</h3>'+
  '<select class="mini" id="fparam" aria-label="Parameter">'+Object.keys(PAR).map(function(k){return '<option value="'+k+'"'+(F.param===k?" selected":"")+'>'+PAR[k].l+(PAR[k].u?" ("+PAR[k].u+")":"")+'</option>'}).join("")+'</select>'+
  (d==null?"":'<span class="chg'+cc+'" title="Change from the start to the end of the selected range">'+ic(dir,"s14")+(d>0?"+":"")+d+' '+par.u+' ('+ri.short+')</span>')+'</div>'+
  rangeCtl("dr",RS.dr)+chartH(pts,o)+'<p class="chsum">'+esc(sumTxt(pts,o))+'</p><div class="chnote">Hatched = no data · full readings kept for 1 year, then daily summaries</div>'+tblBtn("dr")+(TBL.dr?tblHtml(pts,o,"dr"):"")+'</div>';
 
 var note='<div class="card note"><div class="nic">'+ic("pulse","s24")+'</div><div class="nt"><h3>Monitoring note</h3><p>'+esc(shortNote(p))+'</p></div><button class="nbtn" data-more aria-expanded="'+F.more+'">'+(F.more?"Hide details":"View details")+'</button></div>';
 var h=mets+chartCard+todoCard(p)+note+freshCard(p)+tamperCard(p)+guardCard(p);
 var ac=actions(p),crit=(p.state==="critical"||p.state==="warning");
 if(ac.length&&(p.state==='critical'||F.more))h+='<div class="card"><h3>Safe first actions</h3><ul style="margin:0;padding-left:var(--sp-5)">'+ac.map(function(a){return "<li>"+a+"</li>"}).join("")+'</ul><div class="muted small" style="margin-top:var(--sp-2)">No chemical dosing advice until approved by an expert.</div>'+(crit?'<div style="margin-top:var(--sp-3);display:flex;gap:var(--sp-2);flex-wrap:wrap"><button class="btn sm" data-ack="'+p.id+'"'+(p.ack?" disabled":"")+'>I\'m handling it</button><button class="btn sm" data-toast="Calling caretaker '+esc(p.caretaker)+' (demo)">Call caretaker</button><button class="btn sm" data-toast="Marked: sensor looks wrong (demo)">Sensor looks wrong</button></div>':"")+'</div>';
 if(F.more){
 h+='<div class="card sline s-'+p.state+'" role="status">'+ic(ST[p.state].i,"s20")+'<span><b>'+ST[p.state].l+'.</b> '+esc(line(p))+'</span></div>';
 h+='<div class="card"><h3>Stocking → alarm level</h3><div style="margin-bottom:var(--sp-2)">Template: <b>'+p.mixName+'</b> · warn '+p.warn+' / critical '+p.crit+' mg/L</div>'+p.stock.map(function(x){return '<span class="tag '+(x.role==="main"?"main":"")+'" style="margin:0 var(--sp-1) var(--sp-1) 0">'+S[x.sp].en+' <span lang="bn">'+S[x.sp].bn+'</span> · '+x.role+'</span>'}).join("")+'<div class="muted small" style="margin-top:var(--sp-2)">Main species set Warning/Critical (SMS + call). Minor species add a Watch note only.</div></div>';
 h+='<div class="card"><h3>Pond map &amp; devices</h3>'+pondMap(p)+'<div style="margin-top:var(--sp-2)">'+p.nodes.map(function(n){return '<div class="dnode"><b class="id" class="idb">'+n.id+'</b> <span class="tag">'+n.role+'</span><div class="muted small">Battery '+n.batt+'% · signal '+"▂▄▆█".slice(0,n.sig)+(n.sig?"":"none")+' · seen '+fmtAge(nodeSeen(p,n))+' ago</div></div>'}).join("")+(p.gps?'<div class="muted small">GPS (optional): last fix '+fmtAge(p.gps.fix)+' ago · about '+p.gps.m+' m from the install point</div>':"")+'</div></div>';
 var T=p.tests;function age(dd,lim){return '<b class="'+(dd>lim?"val-warn":"")+'">'+dd+' days ago'+(dd>lim?" – overdue":"")+'</b>'}
 h+='<div class="card"><h3>Periodic tests (test kit, logged by hand)</h3><div style="line-height:1.75">Ammonia (TAN): '+T.tanV+' mg/L · '+age(T.tan,7)+' <span class="muted small">(weekly; keep &lt;1)</span><br>Alkalinity: '+age(T.alk,30)+' <span class="muted small">(monthly; aim 60–150 mg/L)</span><br>pH probe calibration: '+age(T.ph,14)+' <span class="muted small">(every 1–2 weeks)</span></div><div class="muted small" style="margin-top:var(--sp-2)">Take samples at dawn and mid-afternoon. A single low reading shows “Verify”; alerts need two readings in a row.</div></div>';
 h+='<div class="card"><h3>Pond details &amp; timeline</h3><dl class="dlist"><dt>Owner</dt><dd>'+esc(p.farmer)+' ('+p.phone+')</dd><dt>Location</dt><dd>'+p.upazila+', '+p.district+'</dd><dt>Size</dt><dd>'+ha(p)+' ha · depth '+p.depth+' m · aerator '+(p.aerator?"yes":"no")+'</dd><dt>Caretaker</dt><dd>'+esc(p.caretaker)+'</dd><dt>Technician</dt><dd>'+D.TECH[p.district]+'</dd></dl><ul class="tl" style="margin-top:var(--sp-4)">'+(p.state!=="normal"?"<li><b>"+hh(minutes-p.since)+"</b> "+ST[p.state].l+" raised</li>":"")+(p.state==="critical"?"<li><b>"+hh(minutes-p.since)+"</b> SMS sent, voice call placed</li>":"")+(p.ack?"<li><b>"+hh(minutes)+"</b> Acknowledged by farmer</li>":"")+"<li><b>Yesterday 17:30</b> Aerator on (log)</li><li><b>Yesterday 08:10</b> Feeding logged</li></ul></div>";
 h+='<div class="card"><h3>Evidence-based note (full)</h3><div>'+esc(insight(p))+'</div><div class="small muted" style="margin-top:var(--sp-2)">Based on this pond\'s last 24 h of readings and thresholds that are still pending expert review. Information only; nothing is changed automatically.</div></div>'}
 return '<div class="detail">'+h+'</div>'}
var drawerId=null,lastKey=null,pushed=false,under="ponds",firstRoute=true;
var BEHIND=["#app","#bottomnav","#more",".skip"];
function drawerInner(p){return '<header class="dhead"><div class="dtitle"><h2 id="drawerTitle">'+p.id+'</h2><div class="dsub">'+esc(speciesLine(p))+' · '+ha(p)+' ha · '+p.district+'</div></div>'+spill(p)+'<button class="iconbtn plain x" aria-label="Close pond details">'+ic("x")+'</button></header><div class="db">'+detailBody(p)+'</div>'}
function shown(e){return !!(e.getClientRects&&e.getClientRects().length)}
function focusKey(el){var as=["data-open","data-pond","data-msg","data-amenu"];for(var i=0;i<as.length;i++){var v=el.getAttribute(as[i]);if(v!=null)return el.tagName.toLowerCase()+(el.classList&&el.classList.length?"."+el.classList[0]:"")+"["+as[i]+'="'+v+'"]'}return null}
function openFrom(el,id){var tag=el.tagName,k=(tag==="BUTTON"||(el.classList&&el.classList.contains("pin")))?focusKey(el):null;lastKey=k||'button.pname[data-pond="'+id+'"]';
 if(location.hash==="#/pond/"+id)return;pushed=true;location.hash="#/pond/"+id}
function restoreFocus(id){var c=lastKey?$$("#main "+lastKey).filter(shown):[];
 if(!c.length)c=$$('#main [data-pond="'+id+'"],#main [data-open="'+id+'"]').filter(shown).sort(function(a,b){return (b.tagName==="BUTTON")-(a.tagName==="BUTTON")});
 if(c[0]&&c[0].focus)c[0].focus({preventScroll:true});else $("#main").focus({preventScroll:true})}
function lockPage(on){var h=document.documentElement;
 if(on){var w=window.innerWidth-h.clientWidth;h.style.paddingRight=w>0?w+"px":"";h.classList.add("lock")}else{h.classList.remove("lock");h.style.paddingRight=""}
 BEHIND.forEach(function(q){var e=$(q);if(!e)return;e.inert=on;if(on)e.setAttribute("aria-hidden","true");else e.removeAttribute("aria-hidden")})}
function showDrawer(id){var d=$("#drawer"),was=drawerId;drawerId=id;F.sel=id;renderDrawer();
 if(was)return;
 lockPage(true);d.classList.add("on");d.setAttribute("aria-hidden","false");$("#scrim").classList.add("on");d.scrollTop=0;
 var x=$(".x",d);(x||d).focus({preventScroll:true})}
function hideDrawer(){var id=drawerId;if(!id)return;drawerId=null;F.sel=null;var d=$("#drawer");d.classList.remove("on");d.setAttribute("aria-hidden","true");$("#scrim").classList.remove("on");lockPage(false);restoreFocus(id)}
function closeDrawer(){if(!drawerId)return;if(pushed&&history.length>1)history.back();else location.hash="#/"+under}
function dkey(a){if(a.id)return "#"+a.id;if(a.classList.contains("x"))return ".x";var as=["data-param","data-more","data-ack","data-toast","data-rng","data-tbl"];
 for(var i=0;i<as.length;i++){var v=a.getAttribute(as[i]);if(v!=null)return a.tagName.toLowerCase()+"["+as[i]+'="'+(window.CSS&&CSS.escape?CSS.escape(v):v)+'"]'}return null}
function renderDrawer(){var p=P.filter(function(x){return x.id===drawerId})[0];if(!p)return;var d=$("#drawer"),sc=d.scrollTop,a=document.activeElement,key=a&&d.contains(a)?dkey(a):null;
 d.innerHTML=drawerInner(p);
 d.scrollTop=sc;fixSvg(d);a11yTables(d);if(key){var e=$(key,d);if(e)e.focus({preventScroll:true})}}
function trapTab(e){var d=$("#drawer"),f=$$('a[href],button:not([disabled]),select,input,textarea,[tabindex]:not([tabindex="-1"])',d).filter(shown),a=document.activeElement;
 if(!f.length){e.preventDefault();d.focus();return}
 var i=f.indexOf(a);if(i<0){e.preventDefault();f[e.shiftKey?f.length-1:0].focus();return}
 if(e.shiftKey&&i===0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}}
(function(){var d=$("#drawer");d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");d.setAttribute("aria-labelledby","drawerTitle");d.removeAttribute("aria-label");d.tabIndex=-1})();
/* ---------- chrome: rail, bottom nav, header ---------- */
var NAV=[{r:"overview",l:"Overview",i:"dash"},{r:"ponds",l:"Ponds",i:"fish"},{r:"history",l:"History",i:"cal"},{r:"species",l:"Species & thresholds",i:"bars"},{r:"devices",l:"Devices & field work",i:"router"},{r:"alerts",l:"Alerts",i:"bell"},{r:"messages",l:"Messages",i:"msg"}];
function buildChrome(){
 $("#rail").innerHTML='<a class="rail-logo" href="#/overview" aria-label="FinSight"><img id="railLogoImg" src="assets/finsight-logo-symbol-96.png" alt="FinSight" width="44" height="43"><span class="rl-text" aria-hidden="true">FinSight</span></a><ul class="rail-nav">'+
  NAV.map(function(n){return '<li><a class="rail-item" href="#/'+n.r+'" data-r="'+n.r+'" data-tip="'+esc(n.l)+'">'+ic(n.i,"s26")+'<span class="lbl">'+esc(n.l)+'</span>'+(n.r==="alerts"?'<b class="count" id="alertCount"></b>':"")+'</a></li>'}).join("")+'</ul>'+
  '<div class="rail-foot"><button class="rail-item small" id="themeBtn" aria-label="Switch light or dark theme" data-tip="Switch light or dark theme"></button><button class="rail-item small" id="railToggle" aria-expanded="false" aria-label="Expand navigation" data-tip="Expand navigation">'+ic("expand","s20")+'<span class="lbl">Collapse</span></button></div>';
 $("#bottomnav").innerHTML='<a href="#/overview" data-r="overview"><span class="pill">'+ic("dash","s24")+'</span>Home</a><a href="#/ponds" data-r="ponds"><span class="pill">'+ic("fish","s24")+'</span>Ponds</a><a href="#/alerts" data-r="alerts"><span class="pill">'+ic("bell","s24")+'</span>Alerts<b class="count" id="alertCount2"></b></a><button id="moreBtn" aria-controls="more" aria-expanded="false"><span class="pill">'+ic("more","s24")+'</span>More</button>';
 $("#more").innerHTML='<a href="#/messages">'+ic("msg")+'Messages</a><a href="#/history">'+ic("cal")+'History</a><a href="#/devices">'+ic("router")+'Devices &amp; field work</a><a href="#/species">'+ic("bars")+'Species &amp; thresholds</a><button data-theme-btn="1">'+ic("moon")+'Switch theme</button>';
 $("#searchIcon").innerHTML=ic("search","s20");setThemeIcon();
 var open=false;try{open=localStorage.getItem("aq-rail")==="open"}catch(_){}setRail(open)}
function setRail(open){$("#app").classList.toggle("rail-open",open);$("#rail").classList.toggle("open",open);var b=$("#railToggle");b.setAttribute("aria-expanded",open);var li=$("#railLogoImg");if(li)li.setAttribute("alt",open?"":"FinSight");var t=open?"Collapse navigation":"Expand navigation";b.setAttribute("aria-label",t);b.setAttribute("data-tip",t);try{localStorage.setItem("aq-rail",open?"open":"closed")}catch(_){}}
function setThemeIcon(){var dark=document.documentElement.dataset.theme==="dark";$("#themeBtn").innerHTML=ic(dark?"sun":"moon","s20")}
/* ---------- router ---------- */
var VIEWS={overview:viewOverview,ponds:viewPonds,history:viewHistory,alerts:viewAlerts,messages:viewMessages,devices:viewDevices,species:viewSpecies};
var cur="ponds",lastCur=null,pendingTop=false;
/* The hash decides what is open: #/<page> shows a page, #/pond/PD-xxx shows the drawer over whichever page was underneath (Ponds when loaded directly). */
function route(){closeAM();var h=location.hash.replace(/^#\/?/,"")||"ponds",m=h.match(/^pond\/(.+)$/),pnd=m?P.filter(function(x){return x.id===m[1]})[0]:null,r;
 if(m)r=under;else{r=VIEWS[h]?h:"ponds";under=r}
 cur=r;F.sel=pnd?pnd.id:null;
 if(pnd&&firstRoute&&r==="ponds"){if(filteredRows().indexOf(pnd)<0){F.state="all";F.district="all";F.species="all";F.q=""}F.jump=true}
 firstRoute=false;if(!pnd)pushed=false;
 render(true);
 if(lastCur!==r||pendingTop){window.scrollTo(0,0);pendingTop=false}lastCur=r;
 $$("[data-r]").forEach(function(a){var on=a.dataset.r===r;a.classList.toggle("on",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
 var mb=$("#moreBtn");if(mb)mb.classList.toggle("on",["messages","devices","species","history"].indexOf(r)>=0);closeMore();
 if(pnd)showDrawer(pnd.id);else hideDrawer()}
function fkey(f){if(!f||!f.closest||!f.closest("#main")||f===document.body)return null;if(f.id)return "#"+f.id;var as=["data-fk","data-amenu","data-msg","data-open","data-pond","data-kpi","data-go","data-page","data-rng","data-tbl","data-df","data-prot"];
 for(var i=0;i<as.length;i++){var v=f.getAttribute(as[i]);if(v!=null)return f.tagName.toLowerCase()+"["+as[i]+'="'+v+'"]'}return null}
function hcOn(){return document.documentElement.dataset.contrast==="high"}
function footer(){return '<footer class="pgfoot">Species limits are drafts pending expert review. <button type="button" class="linkbtn cbtn" data-contrast-btn aria-pressed="'+hcOn()+'">Accessible colours: '+(hcOn()?"On":"Off")+'</button></footer>'}
function render(force){var f=document.activeElement;closeAM();if(!force&&f&&/INPUT|TEXTAREA|SELECT/.test(f.tagName)&&f.closest("#main"))return;
 var keep=f&&f.id==="fq"?f.selectionStart:null,fk=fkey(f),sc=window.scrollY,ks={};$$("[data-keep]").forEach(function(e){ks[e.dataset.keep]=[e.scrollTop,e.scrollLeft]});
 if(f&&f.id==="fparam")f=null;
 $("#main").innerHTML=VIEWS[cur]()+footer();window.scrollTo(0,sc);$$("[data-keep]").forEach(function(e){var s=ks[e.dataset.keep];if(s){e.scrollTop=s[0];e.scrollLeft=s[1]}});
 if(keep!==null){var q=$("#fq");if(q){q.focus();q.setSelectionRange(keep,keep)}}
 else if(fk){var e2=$("#main "+fk);if(e2&&e2.focus)e2.focus({preventScroll:true})}
 var n=activeAlerts().filter(function(r){var l=recLevel(r.i);return !r.i.recovering&&(l==="critical"||l==="warning")}).length;
 ["#alertCount","#alertCount2"].forEach(function(s){var e=$(s);if(e)e.textContent=n||""});
 fixSvg($("#main"));a11yTables($("#main"));syncTitle()}
var seenAck={};
function ackToast(){P.forEach(function(p){var a=p.farmerAck,k=a?a.at+":"+a.by:"";if(seenAck[p.id]!==undefined&&k&&seenAck[p.id]!==k)toast(p.id+" acknowledged by "+p.farmer+" in the farmer app");seenAck[p.id]=k})}
var MSG0=D.MESSAGES.slice();
function fmtMsg(m){var rd=Core.readAt(m.id)!=null?m.pids.filter(function(x){return x==="PD-103"||x==="PD-142"}).length:0,pd=P.filter(function(x){return x.id===m.pond})[0],
 sc=m.scope==="all"?"All 50 ponds":m.scope==="district"?"District: "+m.district:"Pond "+m.pond+(pd?" ("+pd.district+")":"");
 return {id:m.id,d:m.at<0?-1:0,t:m.type,when:(m.at<0?"Yesterday ":"Today ")+hh(m.at),who:"Admin",scope:sc,n:m.n,text:m.text,sms:"not sent",inapp:"saved for "+m.n+" · "+rd+" read",voice:m.type==="Warning"?"not placed":"—",reply:""}}
function syncMsgs(){var cm=Core.msgs(),o=[];for(var i=cm.length-1;i>=0;i--)o.push(fmtMsg(cm[i]));D.MESSAGES=o.concat(MSG0)}
function clockTxt(){return (Core.live()?"Dhaka time ":"Clock ")+hh(minutes)}
function tick(kind){minutes=Core.now();syncMsgs();evalAll();$("#clock").textContent=clockTxt();
 if(kind!=="tick"){ackToast();render();if(drawerId)renderDrawer();return}
 if(AM.btn)return;
 var f=document.activeElement;if(f&&/INPUT|TEXTAREA|SELECT/.test(f.tagName)&&(f.closest("#main")||f.closest("#drawer")))return;
 if(f&&f!==document.body&&(f.closest("#main")||f.closest("#drawer")||f.closest("#more")))return;
 if(cur!=="messages"&&cur!=="history")render();if(drawerId)renderDrawer()}
function applyUI(){var u=Core.ui(),t=u.theme;if(t==="auto")t=(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light";if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;if($("#themeBtn"))setThemeIcon()}}
/* ---------- accessibility helpers ---------- */
var TT={overview:"Overview",ponds:"Ponds",history:"History",alerts:"Alerts",messages:"Messages",devices:"Devices & field work",species:"Species & thresholds"};
function syncTitle(){var t=TT[cur]||"Ponds";if(cur==="alerts")t+=" ("+activeAlerts().length+")";document.title=(F.sel?F.sel+" – ":"")+t+" – FinSight"}
/* SVG text and pin hit areas are sized in real pixels: --k is the scale from viewBox units to CSS pixels */
function fixSvg(root){$$("svg[data-vbw]",root||document).forEach(function(sv){var rc=sv.getBoundingClientRect(),w=rc.width,vb=(sv.getAttribute("viewBox")||"").split(" "),k=w?w/(+sv.getAttribute("data-vbw")):1;if(sv.classList.contains("map")&&vb.length===4&&rc.height)k=Math.min(w/(+vb[2]),rc.height/(+vb[3]));if(!(k>0))k=1;sv.style.setProperty("--k",k.toFixed(3));
 var hit=window.innerWidth<=767?22:12;$$(".pin-hit",sv).forEach(function(c){c.setAttribute("r",(hit/k).toFixed(1))})})}
function a11yTables(root){$$("table",root||document).forEach(function(t){$$("th",t).forEach(function(th){if(!th.hasAttribute("scope"))th.setAttribute("scope","col")});
 if(!t.querySelector("caption")){var w=t.closest("[aria-label]"),c=document.createElement("caption");c.className="sr";c.textContent=((w&&w.getAttribute("aria-label"))||"Data table").replace(/, scrollable table$/,"");t.insertBefore(c,t.firstChild)}})}
var RT;window.addEventListener("resize",function(){clearTimeout(RT);RT=setTimeout(function(){fixSvg();if(cur==="history")render(true);if(drawerId)renderDrawer()},150)});
/* the map pin that has keyboard focus is redrawn on top of its neighbours so its focus indicator is never covered (WCAG 2.4.11) */
function clearHalo(){$$(".pin-focus").forEach(function(n){n.parentNode.removeChild(n)})}
document.addEventListener("focusin",function(e){var t=e.target;clearHalo();
 var tp=t.closest&&t.closest(".tip");if(tp){tp.classList.remove("dismissed");placeTip(tp)}
 if(t.classList&&t.classList.contains("pin")&&t.ownerSVGElement){var sh=t.querySelector(".shape");if(!sh)return;var NS="http://www.w3.org/2000/svg",g=document.createElementNS(NS,"g"),bb=sh.getBBox(),h=document.createElementNS(NS,"circle");
  g.setAttribute("class","pin-focus");g.setAttribute("transform",t.getAttribute("transform"));g.setAttribute("aria-hidden","true");h.setAttribute("class","halo");h.setAttribute("r",(Math.max(bb.width,bb.height)/2+5).toFixed(1));g.appendChild(h);g.appendChild(sh.cloneNode(true));t.ownerSVGElement.appendChild(g)}});
document.addEventListener("focusout",function(e){if(e.target.classList&&e.target.classList.contains("pin"))clearHalo()});
document.addEventListener("mouseover",function(e){var tp=e.target.closest&&e.target.closest(".tip");if(tp){tp.classList.remove("dismissed");placeTip(tp)}});
/* "More" menu: focus moves in, arrow keys, Home/End, Esc returns focus to the button */
function moreItems(){return $$("#more a,#more button")}
function openMore(){var mo=$("#more");mo.classList.add("on");$("#moreBtn").setAttribute("aria-expanded","true");var i=moreItems()[0];if(i)i.focus()}
function closeMore(ret){var mo=$("#more"),was=mo.classList.contains("on");mo.classList.remove("on");var b=$("#moreBtn");if(b){b.setAttribute("aria-expanded","false");if(ret&&was)b.focus()}}
/* ---------- events ---------- */
document.addEventListener("click",function(e){var t=e.target,el;
 if(!t.closest("button,a,input,select")&&(el=t.closest("[data-arow]"))){openFrom(el,el.dataset.arow);return}
 if((el=t.closest("[data-amenu]"))){if(AM.btn===el)closeAM(true);else openAM(el);return}
 if((el=t.closest("[data-amact]"))){var mid=AM.el.dataset.pond,mb=AM.btn;AM.inc=AM.el.dataset.inc;closeAM(false);if(el.dataset.amact==="msg")messageOwner(mid);else if(el.dataset.amact==="ack"){var ap=P.filter(function(x){return x.id===mid})[0],aid=AM.inc,ai=ap.incs.filter(function(x){return x.id===aid})[0];if(ai)reviewInc(ai);else reviewPond(ap);evalPond(ap);toast((ai?ai.id:ap.id)+" reviewed");render(true);if(drawerId)renderDrawer()}else openFrom(mb,mid);return}
 if(AM.btn)closeAM();
 $$(".tip.show").forEach(function(x){if(!x.contains(t))x.classList.remove("show")});
 if((el=t.closest(".tip"))){el.classList.toggle("show");el.classList.remove("dismissed");placeTip(el);return}
 if(t.closest("#drawer .x")||t.id==="scrim"){closeDrawer();return}
 if((el=t.closest("[data-rng]"))){var Rg=RS[el.dataset.rc];Rg.range=el.dataset.rng;if(Rg.range==="custom"&&!Rg.from){Rg.from=isoD(-13);Rg.to=isoD(0)}if(el.dataset.rc==="dr")renderDrawer();else render(true);return}
 if((el=t.closest("[data-tbl]"))){TBL[el.dataset.tbl]=!TBL[el.dataset.tbl];if(el.dataset.tbl==="dr")renderDrawer();else render(true);return}
 if((el=t.closest("[data-morefilt]"))){F.more=!F.more;render(true);return}
 if((el=t.closest("[data-kdev]"))){F.dev=el.dataset.kdev;F.state="all";F.prot="all";F.page=1;location.hash="#/ponds";return}
 if((el=t.closest("[data-prot]"))){F.prot=el.dataset.prot;F.state="all";F.dev="all";F.page=1;location.hash="#/ponds";return}
 if((el=t.closest("[data-df]"))){DF.fresh=DF.fresh===el.dataset.df?"all":el.dataset.df;DF.page=1;render(true);return}
 if(t.closest("[data-dfreset]")){DF.fresh="all";DF.district="all";DF.page=1;render(true);return}
 if((el=t.closest("[data-hpage]"))){HP.page=+el.dataset.hpage;render(true);return}
 if((el=t.closest("[data-dpage]"))){DF.page=+el.dataset.dpage;render(true);return}
 if((el=t.closest("[data-ack]"))){var p=P.filter(function(x){return x.id===el.dataset.ack})[0];reviewPond(p);evalPond(p);toast(p.id+" reviewed");render(true);if(drawerId)renderDrawer();return}
 if((el=t.closest("[data-toast]"))){toast(el.dataset.toast);return}
 if((el=t.closest("[data-param]"))){F.param=el.dataset.param;render(true);if(drawerId)renderDrawer();return}
 if(t.closest("[data-clock]")){Core.jumpTo(nowM()<8*60?14*60:5*60+10);return}
 if(t.closest("[data-more]")){F.more=!F.more;render(true);if(drawerId)renderDrawer();return}
 if((el=t.closest("[data-msg]"))){messageOwner(el.dataset.msg);return}
 if((el=t.closest("[data-open]"))){openFrom(el,el.dataset.open);return}
 if((el=t.closest("[data-apage]"))){AP.page=+el.dataset.apage;render(true);return}
 if((el=t.closest("[data-pond]"))){openFrom(el,el.dataset.pond);return}
 if((el=t.closest("[data-kpi]"))){F.state=F.state===el.dataset.kpi&&F.state!=="all"?"all":el.dataset.kpi;F.page=1;if(cur!=="ponds")location.hash="#/ponds";else render(true);return}
 if((el=t.closest("[data-go]"))){F.state=el.dataset.state;F.page=1;location.hash="#/"+el.dataset.go;return}
 if((el=t.closest("[data-page]"))){F.page=+el.dataset.page;F.jump=false;render(true);return}
 if((el=t.closest("#ct button"))){C.type=el.dataset.t;render(true);return}
 if(t.closest("#sendCancel")){C.confirm=false;render(true);return}
 if(t.closest("#send")){send();return}
 if(t.closest("[data-contrast-btn]")){var h=document.documentElement,hn=h.dataset.contrast==="high"?"default":"high";h.dataset.contrast=hn;try{localStorage.setItem("aq-contrast",hn)}catch(_){}document.querySelectorAll("[data-contrast-btn]").forEach(function(b){b.setAttribute("aria-pressed",hn==="high");b.textContent="Accessible colours: "+(hn==="high"?"On":"Off")});toast("Accessible colours "+(hn==="high"?"on":"off"));return}
 if(t.closest("#themeBtn")||t.closest("[data-theme-btn]")){var d=document.documentElement,n=d.dataset.theme==="dark"?"light":"dark";d.dataset.theme=n;try{localStorage.setItem("pg-theme",n)}catch(_){}Core.setUI({theme:n});setThemeIcon();closeMore();return}
 if(t.closest("#railToggle")){setRail(!$("#rail").classList.contains("open"));return}
 if(t.closest("#moreBtn")){if($("#more").classList.contains("on"))closeMore(true);else openMore();return}
 if(!t.closest("#more"))closeMore()});
document.addEventListener("change",function(e){var t=e.target;
 if(t.id==="fst"){F.state=t.value;F.page=1;render(true)}
 if(t.id==="fsp"){F.species=t.value;F.page=1;render(true)}
 if(t.id==="fd"){F.district=t.value;F.page=1;render(true)}
 if(t.id==="fsort"){F.sort=t.value;F.page=1;render(true)}
 if(t.id==="fparam"){F.param=t.value;render(true);if(drawerId)renderDrawer()}
 if(t.id==="fdv"){F.dev=t.value;F.page=1;render(true)}
 if(t.id==="fpr"){F.prot=t.value;F.page=1;render(true)}
 var hm={hp:"pond",hd:"district",hs:"species",hpar:"param",hst:"state"};if(hm[t.id]){HF[hm[t.id]]=t.value;HP.page=1;render(true)}
 var am={aft:"type",afl:"level",afd:"district",afs:"species"};if(am[t.id]){AF[am[t.id]]=t.value;render(true)}
 if(t.id==="dfd"){DF.district=t.value;DF.page=1;render(true)}
 if(t.id==="mft"){MF.type=t.value;render(true)}if(t.id==="mfd"){MF.district=t.value;render(true)}
 if(t.dataset&&t.dataset.rc&&t.dataset.end){RS[t.dataset.rc][t.dataset.end]=t.value;if(t.dataset.rc==="dr")renderDrawer();else render(true)}
 if(t.id==="cs"){C.scope=t.value;render(true)}if(t.id==="cp"){C.pond=t.value;render(true)}if(t.id==="cd"){C.district=t.value;render(true)}});
var qT;
document.addEventListener("input",function(e){var t=e.target;
 if(t.id==="fq"){F.q=t.value;F.page=1;clearTimeout(qT);var v=t.value;qT=setTimeout(function(){var q=$("#fq");if(q&&q.value===v)render(true)},180)}
 if(t.id==="cx"){C.text=t.value;var s=$(".sms");if(s)s.textContent="[Message from Admin] "+(t.value||"…")}});
document.addEventListener("keydown",function(e){
 if((e.key==="Enter"||e.key===" ")&&e.target.dataset&&e.target.dataset.arow){e.preventDefault();openFrom(e.target,e.target.dataset.arow);return}
 if(AM.btn){var inm=e.target.closest&&e.target.closest("#amenu");
  if(e.key==="Escape"){e.preventDefault();closeAM(true);return}
  if(inm){var its=amItems(),ix=its.indexOf(e.target);
   if(e.key==="ArrowDown"){e.preventDefault();its[(ix+1)%its.length].focus()}
   else if(e.key==="ArrowUp"){e.preventDefault();its[(ix-1+its.length)%its.length].focus()}
   else if(e.key==="Home"){e.preventDefault();its[0].focus()}
   else if(e.key==="End"){e.preventDefault();its[its.length-1].focus()}
   else if(e.key==="Tab")closeAM(true)}}
 else if((e.key==="ArrowDown"||e.key==="ArrowUp")&&e.target.closest&&e.target.closest("[data-amenu]")){e.preventDefault();openAM(e.target.closest("[data-amenu]"),e.key==="ArrowUp")}
 if(e.key==="Escape"){var mon=$("#more").classList.contains("on"),tpo=$$(".tip.show,.tip:hover,.tip:focus");
  if(mon){e.preventDefault();closeMore(true)}
  else if(tpo.length){$$(".tip").forEach(function(x){x.classList.remove("show");x.classList.add("dismissed")})}
  else if(drawerId){e.preventDefault();closeDrawer()}
  if($("#toast").classList.contains("on"))hideToast()}
 if($("#more").classList.contains("on")&&e.target.closest&&e.target.closest("#more")){var its=moreItems(),ix=its.indexOf(e.target);
  if(e.key==="ArrowDown"){e.preventDefault();its[(ix+1)%its.length].focus()}
  else if(e.key==="ArrowUp"){e.preventDefault();its[(ix-1+its.length)%its.length].focus()}
  else if(e.key==="Home"){e.preventDefault();its[0].focus()}
  else if(e.key==="End"){e.preventDefault();its[its.length-1].focus()}
  else if(e.key==="Tab")closeMore()}
 if(e.key==="Tab"&&drawerId)trapTab(e);
 if(e.target.id==="topq"&&e.key==="Enter"){F.q=e.target.value;F.page=1;F.state="all";F.sel=null;if(cur==="ponds")render(true);else location.hash="#/ponds"}
 if((e.key==="Enter"||e.key===" ")&&e.target.classList&&e.target.classList.contains("pin")){e.preventDefault();openFrom(e.target,e.target.dataset.pond)}});
function messageOwner(id){var p=P.filter(function(x){return x.id===id})[0];if(!p)return;
 var tpl={critical:"আপনার পুকুরে ("+id+") অক্সিজেন খুব কম। এখনই এয়ারেটর চালু করুন এবং খাবার বন্ধ রাখুন।",
  warning:phOK(p.r.ph)?"আপনার পুকুরে ("+id+") অক্সিজেন কম। এয়ারেটর চালু করুন এবং খাবার বন্ধ রাখুন।":"আপনার পুকুরের ("+id+") পানির pH স্বাভাবিকের বাইরে। রাসায়নিক দেবেন না; মৎস্য কর্মকর্তার সাথে যোগাযোগ করুন।",
  watch:"আপনার পুকুরে ("+id+") অক্সিজেন কমে আসছে। এয়ারেটর প্রস্তুত রাখুন।",
  device:p.tamper?"আপনার পুকুরের ("+id+") যন্ত্র নাড়ানো বা খোলা হয়েছে বলে সংকেত এসেছে। পাড়ে গিয়ে দেখুন; টেকনিশিয়ান যোগাযোগ করবেন।":"আপনার পুকুরের ("+id+") যন্ত্র পরীক্ষার জন্য টেকনিশিয়ান যোগাযোগ করবেন।",
  offline:"আপনার পুকুরের ("+id+") যন্ত্র প্রায় ৩০ মিনিটের বেশি সময় ধরে তথ্য পাঠাচ্ছে না। বিদ্যুৎ ও নেটওয়ার্ক পরীক্ষা করুন; টেকনিশিয়ান যোগাযোগ করবেন।"};
 C.scope="pond";C.pond=id;C.type=(p.state==="critical"||p.state==="warning")?"Warning":(p.state==="device"||p.offline)?"Device visit":"Advice";C.text=tpl[p.state]||"";
 pendingTop=true;toast("Message to "+p.farmer+" is ready to review. Nothing is sent yet.");
 if(location.hash==="#/messages")route();else location.hash="#/messages"}
function send(){if(!C.text.trim()){toast("Write a message first");$("#cx").focus();return}var rc=recipients();
 if(!(C.confirm&&C.ck===ckey())){C.confirm=true;C.ck=ckey();render(true);return}C.confirm=false;
 Core.sendMessage({scope:C.scope,pond:C.pond,district:C.district,type:C.type,text:C.text});
 C.text="";toast("Message saved for "+rc.length+" pond"+(rc.length===1?"":"s")+" in the app. SMS and voice calls are not connected.");render(true)}
window.addEventListener("hashchange",route);
window.addEventListener("resize",function(){closeAM()});
window.addEventListener("scroll",function(){if(AM.btn&&Date.now()-AM.t>300)closeAM()},true);   /* the 300 ms guard ignores the scroll event that follows scrolling the button into view */
try{var th=localStorage.getItem("pg-theme");document.documentElement.dataset.theme=th||(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}catch(_){document.documentElement.dataset.theme="light"}
try{var hc=localStorage.getItem("aq-contrast");document.documentElement.dataset.contrast=(hc==="high"||hc==="default")?hc:(window.matchMedia&&matchMedia("(prefers-contrast: more)").matches?"high":"default")}catch(_){document.documentElement.dataset.contrast="default"}
applyUI();buildChrome();syncMsgs();evalAll();$("#clock").textContent=clockTxt();route();Core.subscribe(function(k){if(k==="quiet")return;if(k==="ui"){applyUI();return}tick(k)});Core.startTicker(1000);
window.PG.debug={evalAll:evalAll,filterCount:function(st){var o=F.state;F.state=st;var n=filteredRows().length;F.state=o;return n},counts:counts,alertIds:function(){return activeAlerts().map(function(r){return r.i.id})},offlineDevices:offlineDevices,needAttention:function(){return P.filter(function(p){return attnLevel(p)!==null}).length},state:function(id){var p=P.filter(function(x){return x.id===id})[0];return p?{state:p.state,water:p.water,lastKnown:p.water,offline:!!p.offline,lastObs:p.lastObs,r:p.r,seen:p.nodes[0].seen,batt:p.nodes[0].batt,tamper:p.tamper,ack:p.ack,reviewed:p.ack,farmerSeen:(p.incs||[]).length>0&&p.incs.every(function(i){return !!Core.incAckOf(i)&&!Core.incEscalated(i)}),inc:(p.incs||[]).map(function(x){return x.id}),needAck:(p.needAck||[]).length,recovering:!!p.recovering,since:p.since}:null}};
})();
